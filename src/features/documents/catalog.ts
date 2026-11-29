export type Requirement = 'Mandatory' | 'Optional';

export interface DocumentSpec {
  key: string;
  name: string;
  /** Department that provides the document. */
  source: string;
  requirement: Requirement;
}

export interface DocumentGroup {
  key: string;
  title: string;
  documents: DocumentSpec[];
}

const doc = (name: string, source: string, requirement: Requirement, key?: string): DocumentSpec => ({
  key:
    key ??
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, ''),
  name,
  source,
  requirement,
});

/**
 * The documents every DPR needs, copied from the existing Documents screen, plus TCCM Proposal and
 * Transformer & Feeder Load Details, which DPR preparation needs for brownfield work.
 */
export const DOCUMENT_GROUPS: DocumentGroup[] = [
  {
    key: 'core',
    title: 'Core documents',
    documents: [
      doc('TCCM Proposal', 'Operations', 'Optional'),
      doc('TCCM Proceedings', 'Operations', 'Mandatory'),
      doc('TAC', 'Operations', 'Optional'),
      doc('Land Records', 'Operations', 'Optional'),
      doc('Layout Drawing', 'Operations', 'Mandatory'),
      doc('Single Line Diagram (SLD)', 'Operations', 'Mandatory'),
      doc('Block Level Diagram', 'Operations', 'Optional'),
      doc('Finished Ground Level (FGL)', 'Operations', 'Optional'),
      doc('Survey Report', 'Operations', 'Optional'),
      // Optional for station work, mandatory for line work: see requirementFor.
      doc('Grid Map', 'P&C', 'Optional'),
      // One BOQ workbook holds both electrical and civil sheets. It keeps the old "electrical" key so
      // files already attached under that name still count.
      doc('Bill of Quantity (BOQ)', 'P&C', 'Optional', 'bill-of-quantity-electrical'),
      doc('Earth-Mat Design', 'R&D', 'Mandatory'),
      doc('SCADA & SAS Details', 'SCADA', 'Optional'),
      doc('Transformer & Feeder Load Details', 'Operations', 'Mandatory'),
    ],
  },
  {
    key: 'statutory',
    title: 'Statutory documents',
    documents: [
      doc('Forest Clearance Deposit', 'Operations', 'Optional'),
      doc('Railway Crossing Charges', 'Operations', 'Optional'),
      doc('PTCC Approval Charges', 'Operations', 'Optional'),
      doc('Electrical Inspectorate Charges', 'Operations', 'Optional'),
      doc('Statutory Department Fees', 'Operations', 'Optional'),
    ],
  },
  {
    key: 'compensation',
    title: 'Compensation & deposits',
    documents: [
      doc('Land & Crop Compensation', 'Operations', 'Optional'),
      doc('Tree Compensation', 'Operations', 'Optional'),
      doc('Crop Compensation', 'Operations', 'Optional'),
      doc('Tower Foot / Land Compensation', 'Operations', 'Optional'),
      doc('Right of Way Compensation', 'Operations', 'Optional'),
    ],
  },
];

export const ALL_DOCUMENTS: DocumentSpec[] = DOCUMENT_GROUPS.flatMap((g) => g.documents);

/** Documents whose requirement depends on the DPR's work type: mandatory for line work only. */
const MANDATORY_FOR_LINE_WORK = new Set(['grid-map']);

/** Whether a document is mandatory for a DPR of this work type (older DPRs without one count as station work). */
export function requirementFor(spec: DocumentSpec, workType?: string): Requirement {
  if (MANDATORY_FOR_LINE_WORK.has(spec.key)) return workType === 'Line work' ? 'Mandatory' : 'Optional';
  return spec.requirement;
}

/** The spec with its requirement set for this work type. */
export const specFor = (spec: DocumentSpec, workType?: string): DocumentSpec => {
  const requirement = requirementFor(spec, workType);
  return requirement === spec.requirement ? spec : { ...spec, requirement };
};

/** The document groups with requirements set for this work type. */
export const documentGroupsFor = (workType?: string): DocumentGroup[] =>
  DOCUMENT_GROUPS.map((g) => ({ ...g, documents: g.documents.map((d) => specFor(d, workType)) }));

/** All standard documents with requirements set for this work type. */
export const allDocumentsFor = (workType?: string): DocumentSpec[] => ALL_DOCUMENTS.map((d) => specFor(d, workType));

/** The nine documents a brownfield DPR is prepared from (DPR Preparation pulls these in). */
export const PREPARATION_INPUTS = [
  'tccm-proposal',
  'tccm-proceedings',
  'bill-of-quantity-electrical',
  'layout-drawing',
  'single-line-diagram-sld',
  'grid-map',
  'earth-mat-design',
  'scada-sas-details',
  'transformer-feeder-load-details',
] as const;

/** Documents that take PDFs only. The BOQ here is the PDF received from the field; the estimated BOQ workbook goes into the Estimate tab of DPR Preparation. */
export const PDF_ONLY_DOCUMENTS = new Set(['bill-of-quantity-electrical']);
export const pdfOnly = (key?: string): boolean => Boolean(key && PDF_ONLY_DOCUMENTS.has(key));
