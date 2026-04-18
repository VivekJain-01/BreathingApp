@import "tailwindcss";
@import url('https://fonts.googleapis.com/css2?family=Manrope:wght@200;300;400;500;600;700;800&display=swap');

@theme {
  --font-manrope: "Manrope", sans-serif;

  --color-primary: #396946;
  --color-primary-dim: #2c5d3b;
  --color-primary-container: #baefc3;
  --color-on-primary: #e8ffe9;
  --color-on-primary-container: #2b5b3a;

  --color-secondary: #506453;
  --color-secondary-container: #d2e8d3;
  --color-on-secondary-container: #435646;

  --color-surface: #f8faf8;
  --color-surface-dim: #d4dcd9;
  --color-surface-bright: #f8faf8;
  --color-on-surface: #2d3432;
  --color-on-surface-variant: #59615f;

  --color-surface-container-lowest: #ffffff;
  --color-surface-container-low: #f1f4f2;
  --color-surface-container: #eaefec;
  --color-surface-container-high: #e4e9e7;
  --color-surface-container-highest: #dde4e1;

  --color-outline: #757c7a;
  --color-outline-variant: #acb3b1;

  --radius-xl: 0.75rem;
  --radius-2xl: 1rem;
  --radius-3xl: 1.5rem;
}

@layer base {
  body {
    @apply bg-surface text-on-surface font-manrope selection:bg-primary-container selection:text-on-primary-container;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
  }
}

@layer components {
  .breathing-blob {
    background: linear-gradient(135deg, var(--color-primary-container) 0%, var(--color-primary) 100%);
    filter: blur(40px);
    opacity: 0.15;
    z-index: 0;
  }

  .glass-nav {
    @apply backdrop-blur-xl bg-surface/80;
  }

  /* No-Line Rule: boundaries via tonal shifts */
  .no-line-card {
    @apply bg-surface-container-lowest shadow-[0_8px_32px_rgba(57,105,70,0.03)];
  }
}

/* Custom transitions */
.tonal-transition {
  transition: background-color 0.3s ease, color 0.3s ease;
}
