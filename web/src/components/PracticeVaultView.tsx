import React, { useState, useMemo } from 'react';
import type { CatalogDocument } from '../types/catalog';
import { DocumentCard } from './DocumentCard';

interface PracticeVaultViewProps {
  documents: CatalogDocument[];
  onPreview: (doc: CatalogDocument) => void;
}

type PracticeSubFilter = 
  | 'ALL' 
  | 'NPTEL_QUESTION_BANK'
  | 'SEDRA_SMITH'
  | 'ECE321_ARCHIVE'
  | 'ANALOG_GUIDES'
  | 'STANFORD_CME106'
  | 'PROBABILITY_UNITS'
  | 'ECEN303_TAMU'
  | 'LADR' 
  | 'TEXTBOOKS'
  | 'SOLUTIONS_MANUALS'
  | 'SCHAUMS'
  | 'EPMTC_MAPPED' 
  | 'MIT_OCW' 
  | 'MIAMI_MTH210' 
  | 'PROOF_BANK';

interface ModuleBadge {
  id: PracticeSubFilter;
  label: string;
  description: string;
}

const MODULES: ModuleBadge[] = [
  { 
    id: 'ALL', 
    label: 'All Practice & References', 
    description: 'Complete collection of practice sheets, standard textbooks, solution manuals, and university problem archives.'
  },
  { 
    id: 'NPTEL_QUESTION_BANK', 
    label: 'NPTEL 100 Scenario Question Bank', 
    description: '100 scenario-based questions (40 MSQ, 44 MCQ, 16 True/False) with option-by-option breakdowns & lecture justifications.'
  },
  { 
    id: 'SEDRA_SMITH', 
    label: 'Sedra & Smith Solutions & Notes', 
    description: 'Sedra & Smith Microelectronic Circuits complete solutions manual and Kevin Wang LaTeX chapter-by-chapter derivation notes.'
  },
  { 
    id: 'ECE321_ARCHIVE', 
    label: 'ECE 321 Microelectronics Archive', 
    description: '28 Microelectronics lecture slide decks, 12 problem sets with step-by-step solutions, and midterm/final exam question archives.'
  },
  { 
    id: 'ANALOG_GUIDES', 
    label: 'Analog IC Design Guides', 
    description: 'Practical guides covering Current Mirrors, Cascodes, Diff Pairs, Frequency Response, PLLs, ADCs, and LDOs.'
  },
  { 
    id: 'STANFORD_CME106', 
    label: 'Stanford CME 106 Cheatsheets', 
    description: 'Crisp probability & statistical inference summary sheets by Shervine & Afshine Amidi (Stanford University).'
  },
  { 
    id: 'PROBABILITY_UNITS', 
    label: 'PTRP Unit 1-3 Mapped Worksheets', 
    description: 'Characteristic functions, Multivariate Gaussian, Transformations of RVs (Jacobians), and Chebyshev/Chernoff bounds.'
  },
  { 
    id: 'ECEN303_TAMU', 
    label: 'Texas A&M ECEN 303 Problem Sets', 
    description: 'Engineering probability problem sets (1-10) and midterm exams from Texas A&M ECE Department.'
  },
  { 
    id: 'LADR', 
    label: 'Linear Algebra Done Right (4th Ed)', 
    description: 'Sheldon Axler 4th Edition comprehensive solution manual with chapter-by-chapter proofs and master PDF.'
  },
  { 
    id: 'TEXTBOOKS', 
    label: 'Standard Reference Textbooks', 
    description: 'Sedra & Smith, Razavi, Boylestad, Yates & Goodman, Alexander & Sadiku, Stewart, Thomas Calculus, Oppenheim, etc.'
  },
  { 
    id: 'SOLUTIONS_MANUALS', 
    label: 'Official Solution Manuals', 
    description: 'Complete verified solution manuals for Sedra & Smith, Oppenheim, Yates & Goodman PTRP, Walpole & Myers, Thomas Calculus 13th, etc.'
  },
  { 
    id: 'SCHAUMS', 
    label: "Schaum's Outlines & 3,000 Solved", 
    description: "Schaum's 3,000 Solved Problems in Calculus, 3,000 Solved Problems in Physics, Differential Equations, and Probability & Statistics."
  },
  { 
    id: 'EPMTC_MAPPED', 
    label: 'EPMTC301 Syllabus Mapped', 
    description: 'Custom problem sheets mapped directly to Course Outcomes: Subspaces, Linear Maps, & Inner Products.'
  },
  { 
    id: 'MIT_OCW', 
    label: 'MIT OCW 18.06 (Gilbert Strang)', 
    description: 'Exams, problem sets, and verified solutions from MIT 18.06 Linear Algebra course.'
  },
  { 
    id: 'MIAMI_MTH210', 
    label: 'Miami MTH 210 Archive', 
    description: 'University quizzes, assignments, midterm exams, and final exams with detailed rubrics.'
  },
  { 
    id: 'PROOF_BANK', 
    label: 'Abstract Proofs & Worksheets', 
    description: 'Exotic vector spaces, prove/disprove subspaces, Wronskians, and kernel/image derivations.'
  },
];

export const PracticeVaultView: React.FC<PracticeVaultViewProps> = ({
  documents,
  onPreview,
}) => {
  const [selectedModule, setSelectedModule] = useState<PracticeSubFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Filter practice and textbook documents
  const practiceDocs = useMemo(() => {
    return documents.filter((doc) => {
      const cat = doc.category.toLowerCase();
      const path = doc.relative_path.toLowerCase();
      return (
        cat.includes('practice') || 
        cat.includes('linear_algebra_done_right') || 
        cat.includes('textbook') ||
        cat.includes('assignment') ||
        path.includes('practice_and_reference_material') ||
        path.includes('practice_material') ||
        path.includes('linear_algebra_done_right') ||
        path.includes('textbooks') ||
        path.includes('assignments')
      );
    });
  }, [documents]);

  // Apply module & search filter
  const filteredDocs = useMemo(() => {
    return practiceDocs.filter((doc) => {
      const path = doc.relative_path.toLowerCase();
      const title = doc.title.toLowerCase();
      const filename = doc.filename.toLowerCase();
      const subCat = (doc.sub_category || '').toLowerCase();

      // Module match
      let matchesModule = true;
      if (selectedModule === 'NPTEL_QUESTION_BANK') {
        matchesModule = path.includes('nptel') || subCat.includes('nptel') || title.includes('nptel') || filename.includes('nptel') || path.includes('soft_skills');
      } else if (selectedModule === 'SEDRA_SMITH') {
        matchesModule = path.includes('sedra') || filename.includes('sedra') || subCat.includes('sedra');
      } else if (selectedModule === 'ECE321_ARCHIVE') {
        matchesModule = path.includes('ece321') || filename.includes('ece321') || subCat.includes('ece 321');
      } else if (selectedModule === 'ANALOG_GUIDES') {
        matchesModule = path.includes('analog_design_basics') || subCat.includes('analog ic design');
      } else if (selectedModule === 'STANFORD_CME106') {
        matchesModule = path.includes('stanford') || subCat.includes('stanford');
      } else if (selectedModule === 'PROBABILITY_UNITS') {
        matchesModule = path.includes('unit_1_probability') || path.includes('unit_2_joint') || path.includes('unit_3_transformations') ||
                        subCat.includes('probability & rvs') || subCat.includes('joint rvs') || subCat.includes('transformations');
      } else if (selectedModule === 'ECEN303_TAMU') {
        matchesModule = path.includes('ecen303') || filename.includes('ecen303') || subCat.includes('ecen303');
      } else if (selectedModule === 'LADR') {
        matchesModule = path.includes('linear_algebra_done_right') || filename.includes('ladr');
      } else if (selectedModule === 'EPMTC_MAPPED') {
        matchesModule = path.includes('epmtc301_matching') || path.includes('unit_1_linear_algebra') || path.includes('unit_2_matrix_theory');
      } else if (selectedModule === 'MIT_OCW') {
        matchesModule = path.includes('mit_ocw') || path.includes('18.06');
      } else if (selectedModule === 'MIAMI_MTH210') {
        matchesModule = path.includes('miami_mth210') || path.includes('mth210');
      } else if (selectedModule === 'PROOF_BANK') {
        matchesModule = path.includes('abstract_proof') || path.includes('proof_based');
      } else if (selectedModule === 'TEXTBOOKS') {
        matchesModule = (path.includes('textbooks') || doc.category.toLowerCase().includes('textbook')) && 
                        !filename.includes('solution') && !filename.includes('solutions_manual');
      } else if (selectedModule === 'SOLUTIONS_MANUALS') {
        matchesModule = filename.includes('solution') || filename.includes('solutions_manual') || subCat.includes('solution');
      } else if (selectedModule === 'SCHAUMS') {
        matchesModule = filename.includes('schaum') || title.includes("schaum") || subCat.includes('schaum');
      }

      if (!matchesModule) return false;

      // Search query match
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const matchesQuery = 
          title.includes(query) || 
          filename.includes(query) || 
          doc.category_label.toLowerCase().includes(query) ||
          path.includes(query);
        if (!matchesQuery) return false;
      }

      return true;
    });
  }, [practiceDocs, selectedModule, searchQuery]);

  return (
    <div className="view">
      <header className="view-head">
        <div>
          <h1>Problem sets</h1>
          <p>Practice problems, solution manuals and textbooks from NSUT and other universities.</p>
        </div>
      </header>

      <div className="qz-filters">
        <select aria-label="Collection" value={selectedModule} onChange={(e) => setSelectedModule(e.target.value as PracticeSubFilter)}>
          {MODULES.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
        </select>
        <input
          type="search"
          aria-label="Search problem sets"
          placeholder="Search, e.g. Gram-Schmidt or Chapter 3"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>
      <p className="panel-note">
        {filteredDocs.length} files. {MODULES.find((m) => m.id === selectedModule)?.description}
      </p>

      {/* Documents Grid */}
      {filteredDocs.length > 0 ? (
        <div className="doc-grid">
          {filteredDocs.map((doc) => (
            <DocumentCard key={doc.id} document={doc} onPreview={onPreview} />
          ))}
        </div>
      ) : (
        <div className="load-state">
          <h2>No files match</h2>
          <p>Try another collection or a shorter search.</p>
        </div>
      )}
    </div>
  );
};
