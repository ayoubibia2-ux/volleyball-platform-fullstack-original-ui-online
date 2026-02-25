// components/StoryDetailModal.tsx

import React from 'react';
import { Story } from '../types';
import { useTranslation } from '../hooks/useTranslation';

interface StoryDetailModalProps {
  story: Story;
  onClose: () => void;
}

const StoryDetailModal: React.FC<StoryDetailModalProps> = ({ story, onClose }) => {
  const { t } = useTranslation();

  return (
    <div 
      className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4" 
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="story-title"
    >
      <div 
        className="bg-[#1e1e1e] text-white rounded-lg shadow-2xl w-full max-w-3xl h-[90vh] flex flex-col border border-white/20" 
        onClick={e => e.stopPropagation()}
      >
        <header className="relative">
          <img src={story.imageUrl} alt={story.title} className="w-full h-64 object-cover rounded-t-lg" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent"></div>
          <div className="absolute bottom-0 left-0 p-6">
            <p className="text-orange-400 font-semibold">{story.category}</p>
            <h2 id="story-title" className="text-3xl font-bold mt-1">{story.title}</h2>
            <p className="text-gray-400 text-sm mt-2">
              {new Date(story.createdAt).toLocaleDateString(undefined, {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </p>
          </div>
          <button onClick={onClose} className="absolute top-4 right-4 text-white bg-black/50 rounded-full p-2 text-2xl hover:bg-black/80 transition-colors" aria-label={t('cancel')}>
            &times;
          </button>
        </header>
        <main className="flex-grow p-6 overflow-y-auto">
          <div className="prose prose-invert max-w-none text-gray-300" style={{ whiteSpace: 'pre-wrap' }}>
            {story.content || "No content available for this story."}
          </div>
        </main>
      </div>
    </div>
  );
};

export default StoryDetailModal;