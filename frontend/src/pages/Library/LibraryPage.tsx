import React, { useMemo, useState } from 'react';
import { BookOpen, FilePlus2, Search } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';
import { libraryService } from '../../services/libraryService';
import { API_CONFIG } from '../../services/api';
import type { QuestionBank, QuestionType } from '../../types';
import { EmptyState } from '../../components/common/EmptyState';
import { ConfirmModal } from '../../components/common/ConfirmModal';
import { QuestionBankCard } from '../../components/library/QuestionBankCard';
import { BankDetailsModal } from '../../components/library/BankDetailsModal';

type SortOption = 'newest' | 'oldest' | 'most_questions';

export const LibraryPage: React.FC = () => {
  const { questionBanks, deleteQuestionBank, navigate } = useApp();
  const { showToast } = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | QuestionType>('all');
  const [sortBy, setSortBy] = useState<SortOption>('newest');

  const [detailsBank, setDetailsBank] = useState<QuestionBank | null>(null);
  const [bankToDelete, setBankToDelete] = useState<QuestionBank | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleViewDetails = async (bank: QuestionBank) => {
    setDetailsBank(bank);
    if (API_CONFIG.isDemoMode) return;
    try {
      const response = await libraryService.getBankById(bank.id);
      setDetailsBank(response.data);
    } catch (error) {
      showToast({ variant: 'error', title: 'Could not load question bank', description: error instanceof Error ? error.message : 'Please retry.' });
      setDetailsBank(null);
    }
  };

  const uniqueSubjects = useMemo(() => {
    const set = new Set(questionBanks.map((b) => b.subject));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [questionBanks]);

  const filteredBanks = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return questionBanks
      .filter((bank) => {
        if (subjectFilter !== 'all' && bank.subject !== subjectFilter) return false;
        if (typeFilter !== 'all' && bank.questionType !== typeFilter) return false;
        if (query) {
          const matches =
            bank.title.toLowerCase().includes(query) ||
            bank.subject.toLowerCase().includes(query) ||
            bank.topic.toLowerCase().includes(query) ||
            bank.sourceFileName.toLowerCase().includes(query);
          if (!matches) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'newest') {
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        }
        if (sortBy === 'oldest') {
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        }
        return b.questionCount - a.questionCount;
      });
  }, [questionBanks, searchQuery, subjectFilter, typeFilter, sortBy]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 || subjectFilter !== 'all' || typeFilter !== 'all';

  const clearFilters = () => {
    setSearchQuery('');
    setSubjectFilter('all');
    setTypeFilter('all');
    setSortBy('newest');
  };

  const handleConfirmDelete = async () => {
    if (!bankToDelete) return;
    setIsDeleting(true);
    try {
      await libraryService.deleteBank(bankToDelete.id);
      deleteQuestionBank(bankToDelete.id);
      showToast({
        variant: 'info',
        title: 'Question Bank Deleted',
        description: `"${bankToDelete.title}" has been removed from your library.`,
      });
      setBankToDelete(null);
    } catch (error) {
      showToast({ variant: 'error', title: 'Question bank could not be deleted', description: error instanceof Error ? error.message : 'Please retry.' });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F3FF]">
            My Question Library
          </h1>
          <p className="mt-1 text-sm text-[#A5A9C5] tabular-nums">
            {questionBanks.length} saved question {questionBanks.length === 1 ? 'bank' : 'banks'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/generate')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-[#6D28D9] to-[#2546D3] hover:brightness-110 transition-all self-start sm:self-auto whitespace-nowrap shrink-0"
        >
          <FilePlus2 className="w-4 h-4" />
          <span>Generate New Bank</span>
        </button>
      </div>

      {questionBanks.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="Your question library is empty"
          description="Upload study notes in the generator studio to build your first personalized examination bank."
          primaryAction={{
            label: 'Create Question Bank',
            onClick: () => navigate('/generate'),
          }}
        />
      ) : (
        <>
          {/* Search, Filters & Sort Controls */}
          <div className="rounded-2xl bg-[#151B35] border border-[#C4B5FD]/12 p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-5 relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A5A9C5]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by title, subject, topic, or filename..."
                aria-label="Search question banks"
                className="w-full rounded-xl bg-[#10152B] border border-[#C4B5FD]/15 focus:border-[#8B5CF6] pl-10 pr-3.5 py-2.5 text-sm text-[#F5F3FF] placeholder-[#A5A9C5]/60"
              />
            </div>

            <div className="md:col-span-3">
              <select
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
                aria-label="Filter by subject"
                className="w-full rounded-xl bg-[#10152B] border border-[#C4B5FD]/15 focus:border-[#8B5CF6] px-3.5 py-2.5 text-sm text-[#F5F3FF]"
              >
                <option value="all">All Subjects</option>
                {uniqueSubjects.map((subj) => (
                  <option key={subj} value={subj}>
                    {subj}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as 'all' | QuestionType)}
                aria-label="Filter by question type"
                className="w-full rounded-xl bg-[#10152B] border border-[#C4B5FD]/15 focus:border-[#8B5CF6] px-3.5 py-2.5 text-sm text-[#F5F3FF]"
              >
                <option value="all">All Types</option>
                <option value="mcq">MCQ</option>
                <option value="short_answer">Short (2M)</option>
                <option value="long_answer">Long (5M)</option>
                <option value="mixed">Mixed</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                aria-label="Sort question banks"
                className="w-full rounded-xl bg-[#10152B] border border-[#C4B5FD]/15 focus:border-[#8B5CF6] px-3.5 py-2.5 text-sm text-[#F5F3FF]"
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
                <option value="most_questions">Most Questions</option>
              </select>
            </div>
          </div>

          {/* Results Grid or Filter Empty State */}
          {filteredBanks.length === 0 ? (
            <EmptyState
              icon={Search}
              title="No question banks match these filters"
              description="Try adjusting your search keywords, subject filter, or question format."
              primaryAction={
                hasActiveFilters
                  ? { label: 'Reset Filters', onClick: clearFilters }
                  : undefined
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {filteredBanks.map((bank, idx) => (
                <QuestionBankCard
                  key={bank.id}
                  bank={bank}
                  index={idx}
                  onViewDetails={(bank) => void handleViewDetails(bank)}
                  onPractice={(bankId) => navigate('/practice', { bankId })}
                  onRequestDelete={setBankToDelete}
                />
              ))}
            </div>
          )}
        </>
      )}

      {/* Details Modal */}
      <BankDetailsModal
        bank={detailsBank}
        onClose={() => setDetailsBank(null)}
        onStartPractice={(bankId) => navigate('/practice', { bankId })}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={Boolean(bankToDelete)}
        title="Delete Question Bank?"
        description={
          bankToDelete
            ? `Are you sure you want to permanently remove "${bankToDelete.title}" (${bankToDelete.questionCount} questions)? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete Bank"
        variant="danger"
        isLoading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setBankToDelete(null)}
      />
    </div>
  );
};
