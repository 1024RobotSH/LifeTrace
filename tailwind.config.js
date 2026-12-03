/** @type {import('tailwindcss').Config} */
// Q1 / ADR-I00-01：以下字面量全部来源：DESIGN.md §A（唯一事实来源）。
// 值必须 == §A 对应令牌，由 src/styles/tokens-consistency.test.ts 自动校验。
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      // 来源：DESIGN.md §A §5–§9（19 项逐值标注）
      colors: {
        primary: '#FF9A5B',        // 来源：DESIGN.md §A --orange
        'primary-focus': '#F07F3E', // 来源：DESIGN.md §A --orange-d（值不变，配置层色名）
        'primary-soft': '#FFF0E5',  // 来源：DESIGN.md §A --orange-l
        mint: '#3FC9A8',            // 来源：DESIGN.md §A --mint
        'mint-focus': '#28B18F',    // 来源：DESIGN.md §A --mint-d
        'mint-soft': '#E4F8F1',     // 来源：DESIGN.md §A --mint-l
        blue: '#5AA9F0',            // 来源：DESIGN.md §A --blue
        'blue-soft': '#E7F2FE',     // 来源：DESIGN.md §A --blue-l
        coral: '#FF7A95',           // 来源：DESIGN.md §A --coral
        'coral-soft': '#FFE9EE',    // 来源：DESIGN.md §A --coral-l
        lemon: '#FFC93C',           // 来源：DESIGN.md §A --lemon
        'lemon-focus': '#B8860B',   // 来源：DESIGN.md §A --lemon-d
        'lemon-soft': '#FFF6DC',    // 来源：DESIGN.md §A --lemon-l
        ink: '#3A3A44',             // 来源：DESIGN.md §A --ink
        'ink-2': '#6B6B78',         // 来源：DESIGN.md §A --ink-2（V3.0 已修正，原 #7C7C8A 漂移）
        'ink-3': '#AFAFBC',         // 来源：DESIGN.md §A --ink-3
        canvas: '#FFF9F3',          // 来源：DESIGN.md §A --canvas
        surface: '#FFFFFF',         // 来源：DESIGN.md §A --surface
        line: '#F0ECE6',            // 来源：DESIGN.md §A --line
      },
      // 来源：DESIGN.md §A §1.1（唯一字体族，收敛掉旧版多候选栈）
      fontFamily: {
        sans: ['"PingFang SC"', 'sans-serif'],
      },
      // 来源：DESIGN.md §A §3（正文 13 级，值与 §A 一致）
      fontSize: {
        10: '10px',
        11: '11px',
        12: '12px',
        13: '13px',
        14: '14px',
        16: '16px',
        18: '18px',
        21: '21px',
        24: '24px',
        26: '26px',
        28: '28px',
        32: '32px',
        38: '38px',
      },
      // 来源：DESIGN.md §A §10（唯一 9 档，值与 §A 一致）
      borderRadius: {
        none: '0px',
        xs: '6px',
        sm: '11px',
        md: '14px',
        lg: '20px',
        xl: '26px',
        device: '44px',
        pill: '9999px',
        circle: '50%',
      },
      // 来源：DESIGN.md §A §12（暖色阴影，值与 §A 一致）
      boxShadow: {
        flat: 'none',
        soft: '0 3px 10px rgba(120,90,60,.07)',
        medium: '0 8px 24px rgba(120,90,60,.08)',
        brand: '0 10px 24px rgba(255,138,110,.30)',
        device: '0 20px 50px rgba(90,70,50,.18)',
      },
    },
  },
  plugins: [],
}
