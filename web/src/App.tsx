import { lazy, Suspense, useState, useEffect, useMemo, useRef } from 'react';
import type { CatalogData, CatalogDocument, CategoryFilter } from './types/catalog';
import type { AnalyticsData } from './types/analytics';
import type { SolutionsData, QuestionSolution } from './types/solutions';
import { viewFromHash, viewHue, type ActiveNavView } from './destinations';
import { Navbar } from './components/Navbar';
import { SemesterPicker } from './components/SemesterPicker';
import { loadSemester, saveSemester, semesterLabel, semesterOf, type Semester } from './lib/semesters';
import { SubjectTabs } from './components/SubjectTabs';
import { CategoryFilterBar } from './components/CategoryFilter';
import { SubCategoryFilterBar } from './components/SubCategoryFilter';
import { YearFilterBar } from './components/YearFilter';
import { DocumentCard } from './components/DocumentCard';
import { PdfViewerModal } from './components/PdfViewerModal';
import { SyncModal } from './components/SyncModal';
import { EmptyState } from './components/EmptyState';
import { HomeView } from './components/HomeView';
import { HubView } from './components/HubView';
import { LoadState } from './components/LoadState';
import { MobileBottomNav } from './components/MobileBottomNav';
import { AuthModal } from './components/AuthModal';
import { AuthProvider } from './context/AuthContext';
import { Search, X } from 'lucide-react';
import { Analytics } from '@vercel/analytics/react';

const ExamQuestionsView = lazy(() => import('./components/ExamQuestionsView').then((m) => ({ default: m.ExamQuestionsView })));
const AnalyticsView = lazy(() => import('./components/AnalyticsView').then((m) => ({ default: m.AnalyticsView })));
const SolutionsView = lazy(() => import('./components/SolutionsView').then((m) => ({ default: m.SolutionsView })));
const SolutionViewerModal = lazy(() => import('./components/SolutionViewerModal').then((m) => ({ default: m.SolutionViewerModal })));
const PracticeVaultView = lazy(() => import('./components/PracticeVaultView').then((m) => ({ default: m.PracticeVaultView })));
const DriveExplorer = lazy(() => import('./components/DriveExplorer').then((m) => ({ default: m.DriveExplorer })));
const NptelQuizView = lazy(() => import('./components/NptelQuizView').then((m) => ({ default: m.NptelQuizView })));
const UploadView = lazy(() => import('./components/UploadView').then((m) => ({ default: m.UploadView })));
const GateEceView = lazy(() => import('./components/GateEceView').then((m) => ({ default: m.GateEceView })));

const NPTEL_SUBJECT = '06_NPTEL_Developing_Soft_Skills_and_Personality_NPTEL109104107';

const navigate = (view: ActiveNavView) => {
  window.location.hash = `/${view}`;
};

/** Wraps a bundled file (booklet, assignment, handbook) so the document preview can open it. */
function fileAsDocument(url: string, title: string, subject: string): CatalogDocument {
  return {
    id: url,
    title,
    filename: decodeURIComponent(url.split('/').pop() || title),
    subject_id: subject,
    subject_name: subject,
    subject_code: subject,
    category: 'Practice_Material',
    category_label: subject,
    relative_path: url,
    size_bytes: 0,
    size_formatted: '',
    file_type: url.split('.').pop() || 'pdf',
    preview_url: url,
    download_url: url,
  };
}

function AppContent() {
  const [activeNavView, setActiveNavView] = useState<ActiveNavView>(viewFromHash);
  const [catalog, setCatalog] = useState<CatalogData | null>(null);
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null);
  const [solutionsData, setSolutionsData] = useState<SolutionsData | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    return (localStorage.getItem('study_material_theme') as 'dark' | 'light') || 'dark';
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [semester, setSemester] = useState<Semester>(loadSemester);
  const [selectedSubject, setSelectedSubject] = useState<string>('ALL');
  const [activeCategory, setActiveCategory] = useState<CategoryFilter>('ALL');
  const [selectedSubCategory, setSelectedSubCategory] = useState<string>('ALL');
  const [selectedYear, setSelectedYear] = useState<string>('ALL');
  const [activePreviewDoc, setActivePreviewDoc] = useState<CatalogDocument | null>(null);
  /** Courses whose papers can be read question by question. */
  const [questionCodes, setQuestionCodes] = useState<string[]>([]);
  const [questionTopic, setQuestionTopic] = useState<string>();
  const [gateStart, setGateStart] = useState<{ subject: string; topic: string }>();
  const [activeSolutionModal, setActiveSolutionModal] = useState<QuestionSolution | null>(null);

  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onHashChange = () => {
      setActiveNavView(viewFromHash());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Each section has its own colour; on <html> it also reaches dialogs.
  useEffect(() => {
    document.documentElement.style.setProperty('--h', String(viewHue(activeNavView)));
  }, [activeNavView]);

  // Sync theme with document attribute & localStorage
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('study_material_theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  // Keyboard shortcut: Press "/" to focus search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Only the Materials view has this field; elsewhere, and while typing, "/" is just a character.
      if (!searchInputRef.current) return;
      const typing = e.target instanceof HTMLElement && e.target.matches('input, textarea, select');
      if ((e.key === '/' && !typing) || (e.ctrlKey && e.key === 'k')) {
        e.preventDefault();
        searchInputRef.current.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Fetch all static JSON manifests
  const fetchAllData = async (showRefreshState = false) => {
    if (showRefreshState) setIsRefreshing(true);
    try {
      const cacheBust = `?t=${Date.now()}`;
      const load = async <T,>(name: string): Promise<T> => {
        const res = await fetch(`/${name}.json${cacheBust}`, { cache: 'no-store' });
        if (!res.ok) throw new Error(`${name}.json returned ${res.status}`);
        return res.json();
      };
      // Only the catalog is essential: a broken analytics or solutions file must not take the site down.
      const optional = <T,>(name: string) =>
        load<T>(name).catch((err) => {
          console.error(`Could not load ${name}.json:`, err);
          return null;
        });

      const [catData, anaData, solData, codes] = await Promise.all([
        load<CatalogData>('catalog'),
        optional<AnalyticsData>('analytics'),
        optional<SolutionsData>('solutions'),
        optional<string[]>('pyq/index'),
      ]);
      setCatalog(catData);
      if (anaData) setAnalyticsData(anaData);
      if (solData) setSolutionsData(solData);
      if (codes) setQuestionCodes(codes);

      setError(null);
    } catch (err: any) {
      console.error('Data fetch error:', err);
      if (!catalog) {
        setError(err.message);
      }
    } finally {
      setLoading(false);
      if (showRefreshState) setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAllData(false);
  }, []);

  const selectSemester = (next: Semester) => {
    setSemester(next);
    saveSemester(next);
    setSelectedSubject('ALL');
  };

  // The subjects and files of the chosen semester; the Materials filters work inside it
  const scope = useMemo(() => {
    if (!catalog) return null;
    if (semester === 'ALL') return { subjects: catalog.subjects, documents: catalog.documents };
    const subjects = catalog.subjects.filter((s) => semesterOf(s) === semester);
    const ids = new Set(subjects.map((s) => s.id));
    return { subjects, documents: catalog.documents.filter((d) => ids.has(d.subject_id)) };
  }, [catalog, semester]);

  // Unified category matching helper
  const isDocInCategory = (doc: CatalogDocument, catFilter: CategoryFilter): boolean => {
    if (catFilter === 'ALL') return true;
    const cat = doc.category;
    const path = doc.relative_path.toLowerCase();
    const sub = (doc.sub_category || '').toLowerCase();
    const label = (doc.category_label || '').toLowerCase();

    if (catFilter === 'Mid_Semester') {
      return cat === 'Mid_Semester' || path.includes('mid_semester') || sub.includes('mid-semester') || sub.includes('midsem') || label.includes('mid');
    }
    if (catFilter === 'End_Semester') {
      return cat === 'End_Semester' || path.includes('end_semester') || sub.includes('end-semester') || sub.includes('endsem') || label.includes('end');
    }
    if (catFilter === 'Summer_Semester') {
      return cat === 'Summer_Semester' || path.includes('summer_semester') || sub.includes('summer') || label.includes('summer');
    }
    if (catFilter === 'Practice_Material') {
      return cat === 'Practice_Material' || path.includes('practice_material') || sub.includes('practice') || sub.includes('problem set') || sub.includes('cheatsheet');
    }
    if (catFilter === 'Linear_Algebra_Done_Right') {
      return cat === 'Linear_Algebra_Done_Right' || path.includes('linear_algebra_done_right');
    }
    if (catFilter === 'downloaded_notes') {
      return cat === 'downloaded_notes' || path.includes('downloaded_notes') || Boolean(doc.sub_category && doc.sub_category.startsWith('Unit_'));
    }
    if (catFilter === 'Textbooks' || catFilter === 'Textbooks_and_References') {
      return cat === 'Textbooks' || cat === 'Textbooks_and_References' || path.includes('textbooks');
    }
    if (catFilter === 'Assignments') {
      return cat === 'Assignments' || cat === 'Assignments_and_Tutorials' || path.includes('assignments');
    }
    if (catFilter === 'Lab_Manuals_and_Experiments') {
      return cat === 'Lab_Manuals_and_Experiments' || path.includes('lab_manuals');
    }
    if (catFilter === 'Handwritten_Notes') {
      return cat === 'Handwritten_Notes' || path.includes('handwritten_notes');
    }
    if (catFilter === 'Lecture_Slides') {
      return cat === 'Lecture_Slides' || cat === 'Lecture_Slides_Prof_Razavi' || path.includes('lecture_slides');
    }
    if (catFilter === 'Complete_Course_Reference') {
      return cat === 'Complete_Course_Reference' || path.includes('complete_course_reference') || label.includes('master');
    }
    return cat === catFilter || doc.sub_category === catFilter;
  };

  // Dynamically compute category counts for the active subject context
  const { categoryCounts, totalActiveSubjectDocs } = useMemo(() => {
    if (!scope) return { categoryCounts: {} as Record<string, number>, totalActiveSubjectDocs: 0 };
    const counts: Record<string, number> = {};
    let total = 0;

    scope.documents.forEach((doc) => {
      if (selectedSubject !== 'ALL' && doc.subject_id !== selectedSubject) {
        return;
      }
      total += 1;

      const keys: CategoryFilter[] = [
        'Mid_Semester',
        'End_Semester',
        'Summer_Semester',
        'Practice_Material',
        'Linear_Algebra_Done_Right',
        'downloaded_notes',
        'Textbooks',
        'Assignments',
        'Lab_Manuals_and_Experiments',
        'Handwritten_Notes',
        'Lecture_Slides',
        'Syllabus',
        'Guides'
      ];

      keys.forEach((k) => {
        if (isDocInCategory(doc, k)) {
          counts[k] = (counts[k] || 0) + 1;
        }
      });
    });

    return { categoryCounts: counts, totalActiveSubjectDocs: total };
  }, [scope, selectedSubject]);

  // Dynamically compute subcategories for active subject + category
  const availableSubCategories = useMemo(() => {
    if (!scope || activeCategory === 'ALL') return [];
    const subMap: Record<string, number> = {};

    scope.documents.forEach((doc) => {
      if (selectedSubject !== 'ALL' && doc.subject_id !== selectedSubject) return;
      if (!isDocInCategory(doc, activeCategory)) return;

      if (doc.sub_category && doc.sub_category !== activeCategory) {
        subMap[doc.sub_category] = (subMap[doc.sub_category] || 0) + 1;
      }
    });

    return Object.entries(subMap)
      .filter(([_, count]) => count > 0)
      .map(([key, count]) => ({
        key,
        label: key,
        count
      }));
  }, [scope, selectedSubject, activeCategory]);

  // Auto-reset category & subcategory if non-existent in new subject context
  useEffect(() => {
    if (activeCategory !== 'ALL' && (!categoryCounts[activeCategory] || categoryCounts[activeCategory] === 0)) {
      setActiveCategory('ALL');
    }
    setSelectedSubCategory('ALL');
  }, [selectedSubject, categoryCounts]);

  useEffect(() => {
    setSelectedSubCategory('ALL');
  }, [activeCategory]);

  // Calculate available years and document counts per year
  const { availableYears, yearCounts } = useMemo(() => {
    if (!scope) return { availableYears: [], yearCounts: {} };
    const counts: Record<string, number> = {};
    const allKnownYears = new Set<string>();

    scope.documents.forEach((doc) => {
      if (doc.year) {
        // Track count considering subject and category filters
        if (selectedSubject !== 'ALL' && doc.subject_id !== selectedSubject) return;
        if (activeCategory !== 'ALL' && !isDocInCategory(doc, activeCategory)) return;

        if (selectedSubCategory !== 'ALL' && doc.sub_category !== selectedSubCategory) {
          return;
        }

        allKnownYears.add(doc.year);
        counts[doc.year] = (counts[doc.year] || 0) + 1;
      }
    });

    const sortedYears = Array.from(allKnownYears).sort((a, b) => b.localeCompare(a));
    return { availableYears: sortedYears, yearCounts: counts };
  }, [scope, selectedSubject, activeCategory, selectedSubCategory]);

  // Auto-reset year if selected year has 0 documents in new filter
  useEffect(() => {
    if (selectedYear !== 'ALL' && (!yearCounts[selectedYear] || yearCounts[selectedYear] === 0)) {
      setSelectedYear('ALL');
    }
  }, [selectedSubject, activeCategory, selectedSubCategory, yearCounts]);

  // Filtered documents calculation for Materials View
  const filteredDocuments = useMemo(() => {
    if (!scope) return [];

    return scope.documents.filter((doc) => {
      // 1. Subject filter
      if (selectedSubject !== 'ALL' && doc.subject_id !== selectedSubject) {
        return false;
      }

      // 2. Category filter
      if (activeCategory !== 'ALL' && !isDocInCategory(doc, activeCategory)) {
        return false;
      }

      // 3. Sub-Category filter
      if (selectedSubCategory !== 'ALL' && doc.sub_category !== selectedSubCategory) {
        return false;
      }

      // 4. Year filter
      if (selectedYear !== 'ALL' && doc.year !== selectedYear) {
        return false;
      }

      // 5. Search query filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchTitle = doc.title.toLowerCase().includes(q);
        const matchFile = doc.filename.toLowerCase().includes(q);
        const matchSubject = doc.subject_name.toLowerCase().includes(q) || doc.subject_code.toLowerCase().includes(q);
        const matchCategory = doc.category_label.toLowerCase().includes(q);
        const matchSubCategory = doc.sub_category ? doc.sub_category.toLowerCase().includes(q) : false;
        const matchYear = doc.year ? doc.year.includes(q) : false;

        if (!matchTitle && !matchFile && !matchSubject && !matchCategory && !matchSubCategory && !matchYear) {
          return false;
        }
      }

      return true;
    });
  }, [scope, selectedSubject, activeCategory, selectedSubCategory, selectedYear, searchQuery]);

  const handleClearFilters = () => {
    setSearchQuery('');
    setSelectedSubject('ALL');
    setActiveCategory('ALL');
    setSelectedSubCategory('ALL');
    setSelectedYear('ALL');
  };

  if (loading) return <LoadState what="your study material" />;
  if (error || !catalog) return <LoadState what="the file catalog" error={error || 'The catalog is empty.'} onRetry={() => fetchAllData(false)} />;

  return (
    <>
      <Navbar
        theme={theme}
        toggleTheme={toggleTheme}
        activeView={activeNavView}
        onOpenSyncModal={() => setIsSyncModalOpen(true)}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
        isRefreshing={isRefreshing}
      />

      <main className="app-container">
        <Suspense fallback={<LoadState what="this section" />}>
        {activeNavView === 'home' && (
          <HomeView
            catalog={catalog}
            semester={semester === 'ALL' ? 3 : semester}
            onSelectSemester={selectSemester}
            onSearch={(query) => {
              handleClearFilters();
              selectSemester('ALL');
              setSearchQuery(query);
              navigate('materials');
            }}
            onOpenSubject={(subjectId) => {
              handleClearFilters();
              setSelectedSubject(subjectId);
              navigate('materials');
            }}
            onOpenAuthModal={() => setIsAuthModalOpen(true)}
          />
        )}

        {activeNavView === 'study-hub' && <HubView group="study" />}
        {activeNavView === 'tools-hub' && <HubView group="tools" />}

        {activeNavView === 'materials' && (
          <>
            <header className="view-head">
              <div>
                <h1>Materials</h1>
                <p>Past papers, notes, books, lab manuals and syllabi for every semester.</p>
              </div>
              <a className="btn-action" href="#/upload">Upload a document</a>
            </header>

            <SemesterPicker subjects={catalog.subjects} value={semester} onChange={selectSemester} withAll />

            {/* Search & Filters Container */}
            <section className="controls-container">
              {/* Search Bar */}
              <div className="search-wrapper">
                <Search size={20} className="search-icon" />
                <input
                  ref={searchInputRef}
                  type="text"
                  className="search-input"
                  placeholder="Search by topic, subject code (e.g. EAEPC302), exam term, year, or unit..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                {searchQuery && (
                  <button
                    className="search-clear"
                    onClick={() => setSearchQuery('')}
                    title="Clear search"
                    aria-label="Clear search"
                  >
                    <X size={18} />
                  </button>
                )}
              </div>

              {/* Subject Tabs */}
              <SubjectTabs
                subjects={scope?.subjects ?? []}
                selectedSubject={selectedSubject}
                onSelectSubject={setSelectedSubject}
                totalDocuments={scope?.documents.length ?? 0}
              />

              {selectedSubject === NPTEL_SUBJECT && (
                <p className="panel-note">
                  This course also has 500 practice questions and lecture notes. <a className="btn-link" href="#/quizzes">Open NPTEL practice</a>
                </p>
              )}

              {/* Context-Aware Dynamic Category Filter Pills */}
              <CategoryFilterBar
                activeCategory={activeCategory}
                onSelectCategory={setActiveCategory}
                categoryCounts={categoryCounts}
                totalDocuments={totalActiveSubjectDocs}
              />

              {/* Granular Sub-Category / Module Filter Chips */}
              <SubCategoryFilterBar
                availableSubCategories={availableSubCategories}
                selectedSubCategory={selectedSubCategory}
                onSelectSubCategory={setSelectedSubCategory}
              />

              {/* Dynamic Exam Year Filter Pills (Auto-hidden when empty) */}
              <YearFilterBar
                availableYears={availableYears}
                selectedYear={selectedYear}
                onSelectYear={setSelectedYear}
                yearCounts={yearCounts}
              />
            </section>

            {/* Results Header */}
            <div className="results-header">
              <div className="results-count">
                Showing <strong>{filteredDocuments.length}</strong> of <strong>{scope?.documents.length}</strong> documents
                {semester !== 'ALL' && ` in ${semesterLabel(semester)}`}
                {selectedSubject !== 'ALL' && `, ${catalog.subjects.find((s) => s.id === selectedSubject)?.name}`}
                {activeCategory !== 'ALL' && ` (${activeCategory.replace(/_/g, ' ')})`}
                {selectedSubCategory !== 'ALL' && ` • ${selectedSubCategory}`}
                {selectedYear !== 'ALL' && ` • Year ${selectedYear}`}
              </div>

              {(selectedSubject !== 'ALL' || activeCategory !== 'ALL' || selectedSubCategory !== 'ALL' || selectedYear !== 'ALL' || searchQuery) && (
                <button
                  onClick={handleClearFilters}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--accent-primary)',
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Clear All Filters
                </button>
              )}
            </div>

            {/* Document Grid */}
            {filteredDocuments.length > 0 ? (
              <div className="doc-grid">
                {filteredDocuments.map((doc) => (
                  <DocumentCard key={doc.id} document={doc} onPreview={setActivePreviewDoc} />
                ))}
              </div>
            ) : (
              <EmptyState onClearFilters={handleClearFilters} />
            )}
          </>
        )}

        {activeNavView === 'quizzes' && (
          <NptelQuizView onPreviewPdf={(url, title) => setActivePreviewDoc(fileAsDocument(url, title, 'NPTEL'))} />
        )}

        {activeNavView === 'gate-ece' && (
          <GateEceView start={gateStart} onPreviewPdf={(url, title) => setActivePreviewDoc(fileAsDocument(url, title, 'GATE'))} />
        )}

        {activeNavView === 'exam-questions' && (
          <ExamQuestionsView
            catalog={catalog}
            codes={questionCodes}
            subjectId={selectedSubject}
            topic={questionTopic}
            onSelectSubject={(id) => {
              setQuestionTopic(undefined);
              setSelectedSubject(id);
            }}
            onPreview={setActivePreviewDoc}
          />
        )}

        {activeNavView === 'upload' && (
          <UploadView
            catalog={catalog}
            initialSemester={typeof semester === 'number' && semester > 0 ? semester : 3}
            onOpenAuthModal={() => setIsAuthModalOpen(true)}
          />
        )}

        {activeNavView === 'practice' && (
          <PracticeVaultView
            documents={catalog.documents}
            onPreview={setActivePreviewDoc}
          />
        )}

        {activeNavView === 'drive' && (
          <DriveExplorer />
        )}

        {activeNavView === 'analytics' && (analyticsData ? (
          <AnalyticsView
            data={analyticsData}
            catalog={catalog}
            subjectId={selectedSubject}
            onSelectSubject={setSelectedSubject}
            onPreview={setActivePreviewDoc}
            onSolveGate={(subject, topic) => {
              setGateStart({ subject, topic });
              navigate('gate-ece');
            }}
            questionCodes={questionCodes}
            onShowQuestions={(id, topic) => {
              setSelectedSubject(id);
              setQuestionTopic(topic);
              navigate('exam-questions');
            }}
          />
        ) : (
          <LoadState what="exam analytics" error="The analytics file is missing or damaged." onRetry={() => fetchAllData(true)} />
        ))}

        {activeNavView === 'solutions' && (solutionsData ? (
          <SolutionsView
            solutionsData={solutionsData}
            selectedSubjectId={selectedSubject}
            onSelectSubject={(subId) => setSelectedSubject(subId)}
            onSelectSolution={(sol) => setActiveSolutionModal(sol)}
          />
        ) : (
          <LoadState what="the solutions" error="The solutions file is missing or damaged." onRetry={() => fetchAllData(true)} />
        ))}

        {activePreviewDoc && (
          <PdfViewerModal key={activePreviewDoc.id} document={activePreviewDoc} onClose={() => setActivePreviewDoc(null)} />
        )}

        {activeSolutionModal && (
          <SolutionViewerModal solution={activeSolutionModal} onClose={() => setActiveSolutionModal(null)} />
        )}
        </Suspense>

        {/* Sync & Live Refresh Modal */}
        <SyncModal
          isOpen={isSyncModalOpen}
          onClose={() => setIsSyncModalOpen(false)}
          onRefreshLocal={() => fetchAllData(true)}
          isRefreshing={isRefreshing}
          totalDocs={catalog.total_documents}
        />

        {/* Google OAuth & Dual-Storage Modal */}
        <AuthModal
          isOpen={isAuthModalOpen}
          onClose={() => setIsAuthModalOpen(false)}
        />

        <footer className="app-footer">
          <p>
            NSUT ECE study material, maintained by{' '}
            <a href="https://github.com/punitr2007" target="_blank" rel="noopener noreferrer">Punit Ranjan</a>. Files sync daily from Google Drive.
          </p>
        </footer>
      </main>

      <MobileBottomNav activeView={activeNavView} />
      <Analytics />
    </>
  );
}

export function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;

