module.exports = {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: { extend: {
    colors: { ink: '#142b2d', forest: '#186f5b', mint: '#eaf9f2' },
    fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'] },
    boxShadow: { soft: '0 12px 40px rgba(23,61,49,.07)' }
  } },
  plugins: []
};
