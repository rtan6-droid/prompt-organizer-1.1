import React from 'react';

export const LoadingAnimation: React.FC = () => {
  return (
    <div className="flex flex-col justify-center items-center h-48">
      <style>{`
        .ai-loader-container {
          --glow-color: #38bdf8; /* Tailwind's sky-400 */
          --brand-secondary: #38bdf8;
        }
        
        /* --- KEYFRAMES --- */

        /* Document & Scanner */
        @keyframes document-fade-in {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @keyframes scanner-glow {
          0%, 100% { filter: drop-shadow(0 0 1px var(--glow-color)); }
          50% { filter: drop-shadow(0 0 5px var(--glow-color)); }
        }

        @keyframes scanner-move {
          0% { transform: translateY(0px); }
          100% { transform: translateY(85px); }
        }

        /* Text Lines */
        @keyframes line-highlight {
          0%, 100% { fill-opacity: 0.4; }
          50% { fill-opacity: 0.9; }
        }

        /* Data Blocks */
        @keyframes block-fly-out {
          0% {
            opacity: 0;
            transform: translate(70px, 75px) scale(0.1) rotate(-90deg);
          }
          30% {
            opacity: 1;
            transform: translate(70px, 75px) scale(0.3) rotate(0deg);
          }
          100% {
            opacity: 1;
            transform: translate(var(--tx-end), var(--ty-end)) scale(1) rotate(0deg);
          }
        }

        @keyframes block-pulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.05); }
        }

        /* --- STYLES --- */

        .ai-doc {
          animation: document-fade-in 0.5s ease-out forwards;
        }

        .ai-scanner {
          animation:
            scanner-move 3s ease-in-out infinite,
            scanner-glow 1.2s ease-in-out infinite;
        }
        
        .ai-text-line {
          /* Use the scanner animation duration for syncing */
          animation: line-highlight 3s ease-in-out infinite alternate;
        }
        
        .ai-data-block {
          opacity: 0;
          /* This animation moves the <g> wrapper */
          animation: block-fly-out 1.2s cubic-bezier(0.5, 0, 0.1, 1) forwards;
          will-change: transform, opacity;
        }

        .ai-pulsing-rect {
          transform-origin: center;
          /* This animation pulses the <rect> inside the wrapper */
          animation: block-pulse 2s ease-in-out infinite;
          /* The delay should be based on the fly-out animation's delay + duration */
          animation-delay: calc(var(--fly-delay, 0s) + 1.2s);
        }
      `}</style>
      <svg width="250" height="150" viewBox="0 0 250 150" className="ai-loader-container">
        
        {/* Source Document */}
        <g transform="translate(30, 25)" className="ai-doc">
          <rect x="0" y="0" width="80" height="100" rx="4" className="fill-gray-200 dark:fill-gray-800" />
          <g className="fill-gray-400 dark:fill-gray-600">
            {Array.from({ length: 11 }).map((_, i) => (
              <rect
                key={i}
                x="10"
                y={10 + i * 8}
                width={i % 4 === 0 ? 45 : 60}
                height="3"
                rx="1.5"
                className="ai-text-line"
                style={{ animationDelay: `${(i * -0.26)}s` }} // Staggered delay for a wave effect
              />
            ))}
          </g>
          <rect
            x="-5"
            y="5"
            width="90"
            height="2"
            fill="var(--brand-secondary)"
            rx="1"
            className="ai-scanner"
          />
        </g>
        
        {/* Extracted & Organized Blocks */}
        <g>
          {[
            { tx: 160, ty: 45, delay: 0.2 },
            { tx: 190, ty: 45, delay: 0.5 },
            { tx: 160, ty: 75, delay: 0.8 },
            { tx: 190, ty: 75, delay: 1.1 },
          ].map((block, i) => (
            <g
              key={i}
              className="ai-data-block"
              style={{
                animationDelay: `${block.delay}s`,
                '--tx-end': `${block.tx}px`,
                '--ty-end': `${block.ty}px`,
              } as React.CSSProperties}
            >
              <rect
                x="0"
                y="0"
                width="25"
                height="25"
                rx="3"
                className="ai-pulsing-rect fill-brand-secondary/80 dark:fill-brand-secondary/70"
                style={{ '--fly-delay': `${block.delay}s` } as React.CSSProperties}
              />
            </g>
          ))}
        </g>
      </svg>
    </div>
  );
};
