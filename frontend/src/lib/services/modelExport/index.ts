import { getStructuralSectionKind, type StructuralSectionKind } from '../../domain/model.ts';
import type {
  NodalSupport,
  PrescribedNodalDisplacement,
  StructuralElement1D,
  StructuralMaterial,
  StructuralMesh2D,
  StructuralNode,
  StructuralNodalLoad,
  StructuralQuadElement2D,
  StructuralSection,
} from '../../domain/model.ts';
import type { WorkPlane } from '../../viewport/workPlane';

const cloneLineElement = (element: StructuralElement1D): StructuralElement1D => ({
  ...element,
  nodeIds: [element.nodeIds[0], element.nodeIds[1]],
});

const cloneQuadElement = (element: StructuralQuadElement2D): StructuralQuadElement2D => ({
  ...element,
  nodeIds: [element.nodeIds[0], element.nodeIds[1], element.nodeIds[2], element.nodeIds[3]],
});

export interface StructuralModelSnapshot {
  nodes: readonly StructuralNode[];
  lineElements: readonly StructuralElement1D[];
  mesh?: StructuralMesh2D<StructuralQuadElement2D>;
  materials: readonly StructuralMaterial[];
  sections: readonly StructuralSection[];
  nodalLoads: readonly StructuralNodalLoad[];
  prescribedDisplacements: readonly PrescribedNodalDisplacement[];
  nodalSupports: readonly NodalSupport[];
  activeWorkPlane: WorkPlane;
}

export type SavedStructuralSection = StructuralSection & { type: StructuralSectionKind };

export interface StructuralModelDocument {
  schema: 'structural-model';
  version: 1;
  projectId: string;
  name: string;
  generatedAt: string;
  activeWorkPlane: WorkPlane;
  model: {
    nodes: StructuralNode[];
    lineElements: StructuralElement1D[];
    elements: Array<StructuralElement1D | StructuralQuadElement2D>;
    mesh?: StructuralMesh2D<StructuralQuadElement2D>;
    materials: StructuralMaterial[];
    sections: SavedStructuralSection[];
    nodalLoads: StructuralNodalLoad[];
    prescribedDisplacements: PrescribedNodalDisplacement[];
    nodalSupports: NodalSupport[];
    activeWorkPlane: WorkPlane;
  };
}

export const createStructuralModelDocument = (
  snapshot: StructuralModelSnapshot,
  name: string,
  generatedAt = new Date().toISOString(),
): StructuralModelDocument => ({
  schema: 'structural-model',
  version: 1,
  projectId: `project-${crypto.randomUUID()}`,
  name,
  generatedAt,
  activeWorkPlane: snapshot.activeWorkPlane,
  model: {
    nodes: snapshot.nodes.map((node) => ({ ...node, position: { ...node.position } })),
    lineElements: snapshot.lineElements.map(cloneLineElement),
    elements: [
      ...snapshot.lineElements.map(cloneLineElement),
      ...(snapshot.mesh?.elements.map(cloneQuadElement) ?? []),
    ],
    ...(snapshot.mesh
      ? {
          mesh: {
            ...snapshot.mesh,
            boundaryNodeIds: [...snapshot.mesh.boundaryNodeIds],
            generatedNodeIds: [...snapshot.mesh.generatedNodeIds],
            elements: snapshot.mesh.elements.map(cloneQuadElement),
          },
        }
      : {}),
    materials: snapshot.materials.map((material) => ({ ...material })),
    sections: snapshot.sections.map((section) => ({ ...section, type: getStructuralSectionKind(section) })),
    nodalLoads: snapshot.nodalLoads.map((load) => ({ ...load, components: { ...load.components } })),
    prescribedDisplacements: snapshot.prescribedDisplacements.map((displacement) => ({
      ...displacement,
      components: { ...displacement.components },
      activeDofs: [...displacement.activeDofs],
    })),
    nodalSupports: snapshot.nodalSupports.map((support) => ({
      ...support,
      restraints: { ...support.restraints },
    })),
    activeWorkPlane: snapshot.activeWorkPlane,
  },
});

export const ensureJsonFileExtension = (filePath: string): string => {
  const separatorIndex = Math.max(filePath.lastIndexOf('\\'), filePath.lastIndexOf('/'));
  const name = filePath.slice(separatorIndex + 1);
  const extensionIndex = name.lastIndexOf('.');
  if (extensionIndex < 0) {
    return `${filePath}.json`;
  }
  if (name.slice(extensionIndex).toLowerCase() === '.json') {
    return filePath;
  }
  return `${filePath.slice(0, separatorIndex + 1)}${name.slice(0, extensionIndex)}.json`;
};

interface SaveFileHandle {
  name: string;
  createWritable(): Promise<{
    write(contents: string): Promise<void>;
    close(): Promise<void>;
    abort(reason?: unknown): Promise<void>;
  }>;
}

interface SaveFilePickerWindow extends Window {
  showSaveFilePicker?: (options: {
    suggestedName: string;
    types: Array<{
      description: string;
      accept: Record<string, string[]>;
    }>;
  }) => Promise<SaveFileHandle>;
}

export const saveJsonFile = async (
  suggestedName: string,
  getContents: (fileName: string) => string,
): Promise<string | undefined> => {
  const pickerWindow = window as SaveFilePickerWindow;
  if (!pickerWindow.showSaveFilePicker) {
    throw new Error('O seletor de salvamento não está disponível nesta versão do WebView.');
  }

  let fileHandle: SaveFileHandle;
  try {
    fileHandle = await pickerWindow.showSaveFilePicker({
      suggestedName: ensureJsonFileExtension(suggestedName),
      types: [
        {
          description: 'Arquivo JSON',
          accept: { 'application/json': ['.json'] },
        },
      ],
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      return undefined;
    }
    throw error;
  }
  const writable = await fileHandle.createWritable();
  try {
    await writable.write(getContents(fileHandle.name));
    await writable.close();
  } catch (error) {
    await writable.abort(error);
    throw error;
  }
  return fileHandle.name;
};
