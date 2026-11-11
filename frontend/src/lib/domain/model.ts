import type { Position3D } from '../viewport/workPlane';

export interface StructuralNode {
  id: string;
  position: Position3D;
  origin?: 'user' | 'mesh';
}

export interface StructuralElement1D {
  type: 'line1d';
  id: string;
  nodeIds: readonly [string, string];
  materialId?: string;
  sectionId?: string;
}

export interface StructuralMeshElement2D {
  type: string;
  id: string;
  nodeIds: readonly string[];
  materialId?: string;
  sectionId?: string;
}

export interface StructuralQuadElement2D extends StructuralMeshElement2D {
  type: 'quad4';
  nodeIds: readonly [string, string, string, string];
}

export type StructuralElement = StructuralElement1D | StructuralQuadElement2D;

export interface StructuralMesh2D<TElement extends StructuralMeshElement2D = StructuralQuadElement2D> {
  id: string;
  workPlane: 'XY' | 'XZ' | 'YZ';
  cellSize: number;
  boundaryNodeIds: readonly string[];
  generatedNodeIds: readonly string[];
  elements: readonly TElement[];
  polygonArea: number;
  meshedArea: number;
  omittedArea: number;
}

export interface StructuralMaterial {
  id: string;
  name: string;
  elasticModulusGPa: number;
  poissonRatio: number;
  shearModulusGPa: number;
}

export interface AreaStructuralSection {
  id: string;
  name: string;
  areaMm2: number;
  thicknessMm?: never;
}

export interface ThicknessStructuralSection {
  id: string;
  name: string;
  thicknessMm: number;
  areaMm2?: never;
}

export type StructuralSection = AreaStructuralSection | ThicknessStructuralSection;
export type StructuralSectionKind = 'area' | 'thickness';

export const getStructuralSectionKind = (section: StructuralSection): StructuralSectionKind =>
  typeof section.areaMm2 === 'number' ? 'area' : 'thickness';

export const isSectionCompatibleWithElement = (
  section: StructuralSection,
  element: StructuralElement,
): boolean =>
  (element.type === 'line1d' && getStructuralSectionKind(section) === 'area') ||
  (element.type !== 'line1d' && getStructuralSectionKind(section) === 'thickness');

export interface LoadComponents {
  Fx: number;
  Fy: number;
  Fz: number;
  Mx: number;
  My: number;
  Mz: number;
}

export interface DisplacementComponents {
  ux: number;
  uy: number;
  uz: number;
  tx: number;
  ty: number;
  tz: number;
}

export interface SupportConstraints {
  ux: boolean;
  uy: boolean;
  uz: boolean;
  tx: boolean;
  ty: boolean;
  tz: boolean;
}

export interface StructuralNodalLoad {
  id: string;
  nodeId: string;
  components: LoadComponents;
}

// Separate future contract: distributed loads act on elements, unlike nodal loads.
export interface StructuralDistributedLoad {
  elementId: string;
  components: LoadComponents;
}

export interface PrescribedNodalDisplacement {
  id: string;
  nodeId: string;
  components: DisplacementComponents;
  activeDofs: readonly (keyof DisplacementComponents)[];
}

export interface NodalSupport {
  id: string;
  nodeId: string;
  restraints: SupportConstraints;
}
