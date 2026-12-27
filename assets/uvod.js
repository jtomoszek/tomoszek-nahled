/* Běží v hlavičce ještě před vykreslením, aby stránka před úvodní animací neproblikla. Animace se hraje jednou za návštěvu a po klepnutí na logo. */
try { if (!sessionStorage.getItem('uvod') && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.documentElement.classList.add('uvod'); } catch {}
