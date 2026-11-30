'use client';

import { useCallback, useEffect, useState } from 'react';
import { getAudioController } from '@/lib/audio';

interface BurnoutTransitionProps {
  calmMode: boolean;
  soundEnabled: boolean;
  onComplete: () => void;
}

const DIALOGUE_LINES = [
  'You finally turned on the light... I have been waiting for someone to play with me.',
  'Do not walk away now. The real game is waiting right behind my hands—and I know you are curious.',
  'In a moment, I will hold out two pills. Take the red one... come play with me.',
];

export function BurnoutTransition({ calmMode, soundEnabled, onComplete }: BurnoutTransitionProps) {
  const [chatVisible, setChatVisible] = useState(calmMode);
  const [lineIndex, setLineIndex] = useState(0);
  const [wordCount, setWordCount] = useState(1);

  const currentLine = DIALOGUE_LINES[lineIndex] || '';
  const words = currentLine.split(' ');
  const isLineComplete = calmMode || wordCount >= words.length;
  const isLastLine = lineIndex >= DIALOGUE_LINES.length - 1;

  useEffect(() => {
    if (soundEnabled) {
      getAudioController().play('keeper-appear');
    }

    if (calmMode) return;

    const chatTimer = setTimeout(() => {
      setChatVisible(true);
    }, 1800);

    return () => {
      clearTimeout(chatTimer);
    };
  }, [calmMode, soundEnabled]);

  useEffect(() => {
    if (calmMode || !chatVisible) return;
    if (wordCount >= words.length) return;

    const timer = setTimeout(() => {
      setWordCount((c) => c + 1);
      if (soundEnabled) {
        getAudioController().play('text-blip');
      }
    }, 170);

    return () => clearTimeout(timer);
  }, [calmMode, chatVisible, wordCount, words.length, soundEnabled, lineIndex]);

  const handleAdvance = useCallback(() => {
    if (!chatVisible) {
      setChatVisible(true);
      return;
    }
    if (!isLineComplete) {
      setWordCount(words.length);
      return;
    }
    if (!isLastLine) {
      setLineIndex((i) => i + 1);
      setWordCount(1);
      return;
    }
    onComplete();
  }, [chatVisible, isLineComplete, isLastLine, onComplete, words.length]);

  const visibleText = calmMode ? currentLine : words.slice(0, wordCount).join(' ');

  return (
    <div className="keeper-intro-screen" role="main">
      {/* Seamless centered ambient background video (equally side-cropped to remove watermark) */}
      <div className="keeper-video-stage" aria-hidden="true">
        {calmMode ? (
          <img
            src="/estate/keeper-girl.png"
            alt=""
            className="keeper-intro-video"
          />
        ) : (
          <video
            src="/estate/keeper-intro.mp4"
            poster="/estate/keeper-girl.png"
            autoPlay
            muted
            playsInline
            preload="auto"
            disablePictureInPicture
            className="keeper-intro-video"
          />
        )}
      </div>

      {/* Pixelated retro speech bubble at bottom center */}
      {chatVisible && (
        <div className="pixel-chat-dock pixel-chat-enter">
          <button
            type="button"
            className="pixel-bubble-btn"
            onClick={handleAdvance}
            aria-live="polite"
            aria-label={`${currentLine} ${isLineComplete ? (isLastLine ? 'Continue to the pill choice' : 'Next line') : 'Skip typing'}`}
          >
            <svg
              className="pixel-bubble-svg"
              viewBox="0 0 120 44"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path
                d="M6 0 H114 V2 H118 V6 H120 V30 H118 V34 H114 V36 H36 V38 H32 V40 H28 V42 H22 V40 H24 V38 H24 V36 H6 V34 H2 V30 H0 V6 H2 V2 H6 Z"
                fill="#000000"
              />
              <path
                d="M7 2 H113 V4 H116 V7 H118 V29 H116 V32 H113 V34 H34 V36 H30 V38 H26 V40 H24 V38 H26 V34 H7 V32 H4 V29 H2 V7 H4 V4 H7 Z"
                fill="#f4efe6"
              />
              <path
                d="M4 28 H6 V31 H26 V34 H28 V36 H30 V34 H113 V31 H116 V28 H118 V29 H116 V32 H113 V34 H34 V36 H30 V38 H26 V40 H24 V38 H26 V34 H7 V32 H4 V29 Z"
                fill="#cfc7ba"
              />
            </svg>

            <div className="pixel-bubble-content">
              <p className="pixel-bubble-text" data-scene-heading tabIndex={-1}>
                {visibleText}
                {!isLineComplete && <span className="pixel-cursor" aria-hidden="true">▌</span>}
              </p>
              <span className="pixel-bubble-prompt">
                {!isLineComplete
                  ? 'Click to skip'
                  : isLastLine
                  ? 'Play with me ▼'
                  : 'Next ▼'}
              </span>
            </div>
          </button>
        </div>
      )}
    </div>
  );
}
