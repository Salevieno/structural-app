import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { isMeshCurrent } from '../../domain/cartesianMesh.ts';
import { createModelImportService, parseModelFile } from './index.ts';
import {
  createStructuralModelDocument,
  ensureJsonFileExtension,
} from '../modelExport/index.ts';

const validModel = {
  schema: 'structural-model',
  version: 1,
  generatedAt: '2026-11-06T12:00:00.000Z',
  activeWorkPlane: 'XY',
  model: {
    nodes: [
      { id: 'N1', position: { x: 0, y: 0, z: 0 } },
      { id: 'N2', position: { x: 1, y: 0, z: 0 } },
    ],
    lineElements: [
      { type: 'line1d', id: 'E1', nodeIds: ['N1', 'N2'] },
    ],
    mesh: {
      id: 'mesh-1',
      workPlane: 'XY',
      cellSize: 1,
      boundaryNodeIds: ['N1', 'N2'],
      generatedNodeIds: [],
      elements: [],
      polygonArea: 0,
      meshedArea: 0,
      omittedArea: 0,
    },
    materials: [],
    sections: [],
    nodalLoads: [],
    prescribedDisplacements: [],
    nodalSupports: [],
  },
};

test('accepts a valid model file and returns the loaded document', () => {
  const outcome = parseModelFile(validModel);

  assert.equal(outcome.valid, true);
  assert.equal(outcome.data.model.nodes.length, 2);
  assert.deepEqual(outcome.errors, []);
});

test('rejects invalid model files without the required structure', () => {
  const outcome = parseModelFile({
    schema: 'structural-model',
    version: 1,
    generatedAt: '2026-11-06T12:00:00.000Z',
    activeWorkPlane: 'XY',
    model: {},
  });

  assert.equal(outcome.valid, false);
  assert.match(outcome.message, /model/i);
  assert.ok(outcome.errors.length > 0);
});

test('reads a model file through the service layer and rejects malformed JSON', async () => {
  const service = createModelImportService();
  const file = new File(['{ invalid json }'], 'model.json', { type: 'application/json' });

  const outcome = await service.importFile(file);

  assert.equal(outcome.valid, false);
  assert.match(outcome.message, /JSON|ler o arquivo/i);
});

test('exports a complete model that can be imported again, including section types', () => {
  const document = createStructuralModelDocument(
    {
      nodes: [{ id: 'N1', position: { x: 0, y: 1, z: 2 }, origin: 'user' }],
      lineElements: [],
      materials: [],
      sections: [{ id: 'SEC1', name: 'Barra', areaMm2: 100 }],
      nodalLoads: [],
      prescribedDisplacements: [],
      nodalSupports: [],
      activeWorkPlane: 'XY',
    },
    'modelo-teste',
    '2026-11-11T00:00:00.000Z',
  );
  const outcome = parseModelFile(JSON.parse(JSON.stringify(document)));

  assert.equal(outcome.valid, true);
  assert.equal(outcome.data.name, 'modelo-teste');
  assert.equal(outcome.data.model.sections[0].type, 'area');
  assert.deepEqual(outcome.data.model.nodes, document.model.nodes);
  assert.equal(outcome.data.model.mesh, undefined);
});

test('preserves the full backend model contract when exporting an assigned mesh', () => {
  const document = createStructuralModelDocument(
    {
      nodes: [
        { id: 'N1', position: { x: 0, y: 0, z: 0 } },
        { id: 'N2', position: { x: 1, y: 0, z: 0 } },
        { id: 'N3', position: { x: 1, y: 1, z: 0 } },
        { id: 'N4', position: { x: 0, y: 1, z: 0 }, origin: 'mesh' },
      ],
      lineElements: [
        { type: 'line1d', id: 'E1', nodeIds: ['N1', 'N2'], materialId: 'MAT1', sectionId: 'SEC1' },
      ],
      mesh: {
        id: 'MESH1',
        workPlane: 'XY',
        cellSize: 1,
        boundaryNodeIds: ['N1', 'N2', 'N3'],
        generatedNodeIds: ['N4'],
        elements: [
          { type: 'quad4', id: 'Q1', nodeIds: ['N1', 'N2', 'N3', 'N4'], materialId: 'MAT1', sectionId: 'SEC2' },
        ],
        polygonArea: 1,
        meshedArea: 1,
        omittedArea: 0,
      },
      materials: [
        { id: 'MAT1', name: 'Aço', elasticModulusGPa: 200, poissonRatio: 0.3, shearModulusGPa: 80 },
      ],
      sections: [
        { id: 'SEC1', name: 'Barra', areaMm2: 100 },
        { id: 'SEC2', name: 'Placa', thicknessMm: 10 },
      ],
      nodalLoads: [
        { id: 'LOAD1', nodeId: 'N1', components: { Fx: 1, Fy: 0, Fz: 0, Mx: 0, My: 0, Mz: 0 } },
      ],
      prescribedDisplacements: [
        {
          id: 'PD1',
          nodeId: 'N1',
          components: { ux: 0, uy: 0, uz: 0, tx: 0, ty: 0, tz: 0 },
          activeDofs: ['ux'],
        },
      ],
      nodalSupports: [
        {
          id: 'SUP1',
          nodeId: 'N1',
          restraints: { ux: true, uy: true, uz: false, tx: false, ty: false, tz: false },
        },
      ],
      activeWorkPlane: 'XY',
    },
    'modelo-malhado',
  );
  const outcome = parseModelFile(JSON.parse(JSON.stringify(document)));

  assert.equal(outcome.valid, true);
  assert.equal(outcome.data.model.elements.length, 2);
  assert.deepEqual(outcome.data.model, document.model);
  assert.equal(outcome.data.model.sections[1].type, 'thickness');
});

test('ensures saved filenames use the JSON extension', () => {
  assert.equal(ensureJsonFileExtension('modelo'), 'modelo.json');
  assert.equal(ensureJsonFileExtension('C:\\modelos\\estrutura.JSON'), 'C:\\modelos\\estrutura.JSON');
  assert.equal(ensureJsonFileExtension('C:\\modelos\\estrutura.txt'), 'C:\\modelos\\estrutura.json');
});

test('the documented example model can be imported and has an up-to-date mesh', async () => {
  const example = JSON.parse(
    await readFile(new URL('../../../../docs/structural-model-example.json', import.meta.url), 'utf8'),
  );
  const outcome = parseModelFile(example);

  assert.deepEqual(outcome.errors, []);
  const { mesh, nodes } = outcome.data.model;
  const contourNodes = nodes.filter((node) => node.origin !== 'mesh');
  assert.equal(isMeshCurrent(mesh, contourNodes, mesh.cellSize, outcome.data.activeWorkPlane), true);
});
