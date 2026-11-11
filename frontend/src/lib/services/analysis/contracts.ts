import type {
  DisplacementComponents,
  LoadComponents,
  NodalSupport,
  PrescribedNodalDisplacement,
  StructuralElement1D,
  StructuralMaterial,
  StructuralMesh2D,
  StructuralNode,
  StructuralNodalLoad,
  StructuralQuadElement2D,
  StructuralSection,
} from '../../domain/model';
import type { WorkPlane } from '../../viewport/workPlane';
import type { StructuralResultsDocument } from '../resultsImport';

export const ANALYSIS_CONTRACT_VERSION = 1;

export const ANALYSIS_COMMANDS = {
  run: 'run_analysis',
} as const;

export const BACKEND_DIAGNOSTIC_COMMAND = 'backend_diagnostic';
export const BACKEND_DIAGNOSTIC_RESPONSE = 'structural-app-backend-ready';

export interface AnalysisModelSnapshot {
  nodes: readonly StructuralNode[];
  lineElements: readonly StructuralElement1D[];
  mesh: StructuralMesh2D<StructuralQuadElement2D>;
  materials: readonly StructuralMaterial[];
  sections: readonly StructuralSection[];
  nodalLoads: readonly StructuralNodalLoad[];
  prescribedDisplacements: readonly PrescribedNodalDisplacement[];
  nodalSupports: readonly NodalSupport[];
  activeWorkPlane: WorkPlane;
}

type AssignedElement<T> = T & { materialId: string; sectionId: string };

export type AnalysisLineElement = AssignedElement<StructuralElement1D>;
export type AnalysisQuadElement = AssignedElement<StructuralQuadElement2D>;

export interface AnalysisMeshSnapshot extends Omit<StructuralMesh2D<StructuralQuadElement2D>, 'elements'> {
  elements: readonly AnalysisQuadElement[];
}

export interface AnalysisModelContract {
  nodes: readonly StructuralNode[];
  lineElements: readonly AnalysisLineElement[];
  mesh: AnalysisMeshSnapshot;
  materials: readonly StructuralMaterial[];
  sections: readonly StructuralSection[];
  nodalLoads: readonly StructuralNodalLoad[];
  prescribedDisplacements: readonly PrescribedNodalDisplacement[];
  nodalSupports: readonly NodalSupport[];
  activeWorkPlane: WorkPlane;
}

export interface AnalysisRequest {
  contractVersion: typeof ANALYSIS_CONTRACT_VERSION;
  analysisId: string;
  model: AnalysisModelContract;
}

export type AnalysisOutcome =
  {
    analysisId: string;
    status: 'completed';
    completedAt: string;
    simulated: false;
    results: StructuralResultsDocument;
  };

export interface AnalysisService {
  readonly implementation: 'tauri';
  start(request: AnalysisRequest): Promise<AnalysisOutcome>;
}

export interface AnalysisTauriTransport {
  invoke<T>(command: string, args: Record<string, unknown>): Promise<T>;
}

export interface AnalysisUiState {
  analysisId: string;
  status: 'running' | 'completed' | 'failed';
  message: string;
}

const withAssignments = <T extends { id: string; materialId?: string; sectionId?: string }>(
  element: T,
): AssignedElement<T> => {
  if (typeof element.id !== 'string' || !element.id.trim()) {
    throw new Error('Element is missing an ID.');
  }
  if (!element.materialId?.trim() || !element.sectionId?.trim()) {
    throw new Error(`Element ${element.id} is missing a material or section assignment.`);
  }
  return { ...element, materialId: element.materialId, sectionId: element.sectionId };
};

const requireRecordId = <T extends { id: string }>(record: T, label: string): T => {
  if (typeof record.id !== 'string' || !record.id.trim()) {
    throw new Error(`${label} is missing an ID.`);
  }
  return record;
};

const cloneSection = (section: StructuralSection): StructuralSection => {
  if (typeof section.id !== 'string' || !section.id.trim()) {
    throw new Error('Section is missing an ID.');
  }
  const hasArea = Object.prototype.hasOwnProperty.call(section, 'areaMm2');
  const hasThickness = Object.prototype.hasOwnProperty.call(section, 'thicknessMm');
  if (hasArea === hasThickness) {
    throw new Error(`Section ${section.id} must define exactly one of areaMm2 or thicknessMm.`);
  }
  if ('areaMm2' in section) {
    if (!Number.isFinite(section.areaMm2) || section.areaMm2 <= 0) {
      throw new Error(`Section ${section.id} must have a finite positive measurement.`);
    }
    return { id: section.id, name: section.name, areaMm2: section.areaMm2 };
  }
  if (!Number.isFinite(section.thicknessMm) || section.thicknessMm <= 0) {
    throw new Error(`Section ${section.id} must have a finite positive measurement.`);
  }
  return { id: section.id, name: section.name, thicknessMm: section.thicknessMm };
};

export const createAnalysisRequest = (
  model: AnalysisModelSnapshot,
  analysisId: string,
): AnalysisRequest => {
  const { mesh } = model;
  return {
    contractVersion: ANALYSIS_CONTRACT_VERSION,
    analysisId,
    model: {
      nodes: model.nodes.map((node) => ({ ...node, position: { ...node.position } })),
      lineElements: model.lineElements.map((element) =>
        withAssignments({ ...element, nodeIds: [...element.nodeIds] }),
      ),
      mesh: {
        id: mesh.id,
        workPlane: mesh.workPlane,
        cellSize: mesh.cellSize,
        boundaryNodeIds: [...mesh.boundaryNodeIds],
        generatedNodeIds: [...mesh.generatedNodeIds],
        elements: mesh.elements.map((element) =>
          withAssignments({ ...element, nodeIds: [...element.nodeIds] }),
        ),
        polygonArea: mesh.polygonArea,
        meshedArea: mesh.meshedArea,
        omittedArea: mesh.omittedArea,
      },
      materials: model.materials.map((material) => ({ ...material })),
      sections: model.sections.map(cloneSection),
      nodalLoads: model.nodalLoads.map((load) => ({
        ...requireRecordId(load, 'Nodal load'),
        components: { ...load.components } satisfies LoadComponents,
      })),
      prescribedDisplacements: model.prescribedDisplacements.map((displacement) => ({
        ...requireRecordId(displacement, 'Prescribed displacement'),
        components: { ...displacement.components } satisfies DisplacementComponents,
        activeDofs: [...displacement.activeDofs],
      })),
      nodalSupports: model.nodalSupports.map((support) => ({
        ...requireRecordId(support, 'Nodal support'),
        restraints: { ...support.restraints },
      } satisfies NodalSupport)),
      activeWorkPlane: model.activeWorkPlane,
    },
  };
};
