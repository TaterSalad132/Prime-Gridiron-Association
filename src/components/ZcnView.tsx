import type { BanterPost, ChadBlitzSchedule } from '../types';
import { BanterView } from './BanterView';
import { ChadBlitzProfile } from './ChadBlitzProfile';

export type ZcnSection = 'columns' | 'chad';

interface ZcnViewProps {
  section: ZcnSection;
  onChangeSection: (section: ZcnSection) => void;
  posts: BanterPost[];
  initialPostId?: string | null;
  onClearInitialPost?: () => void;
  onSelectPostId?: (postId: string | null) => void;
  onOpenArticleFromChad: (postId: string) => void;
  onAddPost: (post: BanterPost) => void;
  onDeletePost: (id: string) => void;
  currentWeek: number;
  chadSchedule: ChadBlitzSchedule | null;
  generatingChad: boolean;
  chadError: string | null;
  onClearChadError: () => void;
  onGenerateChadColumn: (week?: number) => Promise<BanterPost>;
}

export function ZcnView({
  section,
  onChangeSection,
  posts,
  initialPostId,
  onClearInitialPost,
  onSelectPostId,
  onOpenArticleFromChad,
  onAddPost,
  onDeletePost,
  currentWeek,
  chadSchedule,
  generatingChad,
  chadError,
  onClearChadError,
  onGenerateChadColumn,
}: ZcnViewProps) {
  return (
    <div className="space-y-6">
      {/* Unified ZCN (Zero Coverage Network) Header Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#D4A843]/20">
        <div>
          <p className="text-xs font-medium text-[#E8C15A] tracking-wide">
            ZCN · Zero Coverage Network
          </p>
          <p className="text-xs sm:text-sm text-[#9CB8A8] mt-0.5">
            Official press box of The PGA — home of Chad Blitz and weekly columns.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="ZCN sections"
          className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#0E2F21] border border-white/[0.08] self-start sm:self-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={section === 'columns'}
            onClick={() => onChangeSection('columns')}
            className={`px-4 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              section === 'columns'
                ? 'bg-[#17402E] text-[#FAF8F2] shadow-sm'
                : 'text-[#9CB8A8] hover:text-white'
            }`}
          >
            Weekly Columns
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={section === 'chad'}
            onClick={() => onChangeSection('chad')}
            className={`px-4 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              section === 'chad'
                ? 'bg-[#17402E] text-[#FAF8F2] shadow-sm'
                : 'text-[#9CB8A8] hover:text-white'
            }`}
          >
            Chad Blitz
          </button>
        </div>
      </div>

      {section === 'columns' ? (
        <BanterView
          posts={posts}
          initialPostId={initialPostId}
          onClearInitialPost={onClearInitialPost}
          onSelectPostId={onSelectPostId}
          onOpenAuthorProfile={() => onChangeSection('chad')}
          onAddPost={onAddPost}
          onDeletePost={onDeletePost}
          currentWeek={currentWeek}
          chadSchedule={chadSchedule}
          generatingChad={generatingChad}
          chadError={chadError}
          onClearChadError={onClearChadError}
          onGenerateChadColumn={onGenerateChadColumn}
        />
      ) : (
        <ChadBlitzProfile
          posts={posts}
          onOpenArticle={onOpenArticleFromChad}
        />
      )}
    </div>
  );
}
