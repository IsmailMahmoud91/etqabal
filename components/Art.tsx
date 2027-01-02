// The site's own drawings (no outside images): one scene for the home page and one duotone mark per kind, type and stage.
// Colours come from the element's --tone / --tone-soft, so each education type keeps one colour everywhere.
const S = { fill: "none", stroke: "currentColor", strokeWidth: 2.4, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const MARK: Record<string, React.ReactNode> = {
  // types
  gov: <><path className="f" d="M8 20h32v20H8z" /><path {...S} d="M6 20 24 9l18 11M8 20h32M11 20v20M19 20v20M29 20v20M37 20v20M5 40h38" /></>,
  exp: <><path className="f" d="M9 12h30v22H9z" /><path {...S} d="M9 12h30v22H9zM24 34v6M17 40h14M15 27l4-9 4 9M16.5 24h5M28 18h6M31 18v9M28 27h6" /></>,
  private: <><path className="f" d="M10 18h28v22H10z" /><path {...S} d="M10 40V18h28v22M6 40h36M24 18V7l8 3.5-8 3.5M20 40v-8h8v8M15 24h4M29 24h4M15 30h1M32 30h1" /></>,
  lang: <><path className="f" d="M6 9h24v18H18l-6 6v-6H6z" /><path {...S} d="M6 9h24v18H18l-6 6v-6H6zM34 18h8v16h-5v6l-6-6h-9v-3M13 15h10M18 13v2M21 15c-1 4-4 6-7 7M15 18c1 2 4 4 7 4" /></>,
  intl: <><circle className="f" cx="24" cy="24" r="16" /><path {...S} d="M24 8a16 16 0 1 0 0 32 16 16 0 0 0 0-32zM8 24h32M24 8c6 5 6 27 0 32M24 8c-6 5-6 27 0 32M11 15h26M11 33h26" /></>,
  azhar: <><path className="f" d="M12 40V24c0-7 6-11 12-15 6 4 12 8 12 15v16z" /><path {...S} d="M12 40V24c0-7 6-11 12-15 6 4 12 8 12 15v16zM24 9V5M7 40h34M20 40v-8a4 4 0 0 1 8 0v8M6 40V20M42 40V20" /></>,
  // kinds and stages
  nursery: <><path className="f" d="M7 26h15v14H7zM26 26h15v14H26zM16 10h16v14H16z" /><path {...S} d="M7 26h15v14H7zM26 26h15v14H26zM16 10h16v14H16zM12 36l2.5-6 2.5 6M31 31h5M33.5 31v5M22 14v6h3a2 2 0 0 0 0-4h-3" /></>,
  kg: <><path className="f" d="M24 8a10 10 0 0 1 10 10c0 7-6 11-10 11s-10-4-10-11A10 10 0 0 1 24 8z" /><path {...S} d="M24 8a10 10 0 0 1 10 10c0 7-6 11-10 11s-10-4-10-11A10 10 0 0 1 24 8zM24 29l-2 3h4l-2-3M24 32c0 4-4 4-4 8M30 14c-1-1.500-2.500-2.500-4-2.800" /></>,
  primary: <><path className="f" d="M13 18a8 8 0 0 1 8-8h6a8 8 0 0 1 8 8v22H13z" /><path {...S} d="M13 40V18a8 8 0 0 1 8-8h6a8 8 0 0 1 8 8v22zM20 10V7h8v3M18 27h12v13H18zM13 30H9v8h4M35 30h4v8h-4M20 19h8M24 27v4" /></>,
  prep: <><path className="f" d="M24 13c-5-4-11-4-17-3v26c6-1 12-1 17 3 5-4 11-4 17-3V10c-6-1-12-1-17 3z" /><path {...S} d="M24 13c-5-4-11-4-17-3v26c6-1 12-1 17 3 5-4 11-4 17-3V10c-6-1-12-1-17 3zM24 13v26M12 17c3-.3 5 0 7 1M12 23c3-.3 5 0 7 1M29 18c2-1 4-1.300 7-1M29 24c2-1 4-1.300 7-1" /></>,
  secondary: <><path className="f" d="M20 20 11 36a3 3 0 0 0 2.700 4h20.600a3 3 0 0 0 2.700-4L28 20z" /><path {...S} d="M20 8v12l-9 16a3 3 0 0 0 2.700 4h20.600a3 3 0 0 0 2.700-4L28 20V8M17 8h14M15 30h18M22 35h.1M28 34h.1" /></>,
  higher: <><path className="f" d="M12 22v10c0 3 6 6 12 6s12-3 12-6V22l-12 6z" /><path {...S} d="M4 18 24 9l20 9-20 9zM12 22v10c0 3 6 6 12 6s12-3 12-6V22M44 18v12" /></>,
  school: <><path className="f" d="M8 22h32v18H8z" /><path {...S} d="M8 40V22h32v18M4 40h40M16 22v-6l8-7 8 7v6M20 40v-9h8v9M24 15v3M13 28h2M33 28h2M13 34h2M33 34h2" /></>,
};
export function Mark({ name, size = 48 }: { name: string; size?: number }) {
  return <svg className="mark" viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">{MARK[name] || MARK.school}</svg>;
}
// A quiet strip of rooftops used behind logos on cards and on the school page.
export function Skyline() {
  return <svg className="skyline" viewBox="0 0 320 96" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <circle cx="262" cy="26" r="13" className="s2" />
    <path className="s1" d="M0 96V66h26V52h34v44zM214 96V60h22V46l17-12 17 12v14h50v36z" />
    <path className="s2" d="M60 96V58h20V44l24-17 24 17v14h20v38zM160 96V70h40v26z" />
    <path className="s3" d="M96 96V78h16v18zM72 66h9v9h-9zM127 66h9v9h-9zM100 48h8v10h-8zM246 96V80h14v16zM224 68h8v8h-8zM276 68h8v8h-8zM296 68h8v8h-8zM14 74h8v8h-8zM38 62h8v8h-8zM170 78h7v7h-7zM184 78h7v7h-7z" />
  </svg>;
}
// Home page scene: a school under a large magnifier with the check mark of the logo, a bus and trees.
export function Scene() {
  return (
    <svg className="scene" viewBox="0 0 520 360" aria-hidden="true">
      <ellipse cx="260" cy="326" rx="246" ry="26" fill="#cfe6df" />
      <g fill="#ffffff"><path d="M62 84a18 18 0 0 1 34-8 15 15 0 0 1 24 12 12 12 0 0 1-4 23H66a14 14 0 0 1-4-27z" /><path d="M420 52a14 14 0 0 1 26-6 12 12 0 0 1 19 9 10 10 0 0 1-3 18h-39a11 11 0 0 1-3-21z" /></g>
      <g><path d="M96 178h328v144H96z" fill="#ffffff" /><path d="M96 178h328v14H96z" fill="#3d6fae" /><path d="M194 130l66-50 66 50v192H194z" fill="#e3ecf6" /><path d="M182 138l78-60 78 60" fill="none" stroke="#1f5f52" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M260 78V34" stroke="#1f5f52" strokeWidth="5" strokeLinecap="round" /><path d="M260 36h44l-10 12 10 12h-44z" fill="#84487a" />
        <circle cx="260" cy="146" r="20" fill="#ffffff" stroke="#1f5f52" strokeWidth="5" /><path d="M260 134v12l8 5" fill="none" stroke="#1f5f52" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M232 322v-66a28 28 0 0 1 56 0v66z" fill="#2a7f6c" /><path d="M260 230v92" stroke="#1f5f52" strokeWidth="4" /><circle cx="252" cy="282" r="3" fill="#fff" /><circle cx="268" cy="282" r="3" fill="#fff" />
        <g fill="#b9d4ea"><path d="M116 208h28v32h-28zM156 208h28v32h-28zM336 208h28v32h-28zM376 208h28v32h-28zM116 258h28v32h-28zM156 258h28v32h-28zM336 258h28v32h-28zM376 258h28v32h-28zM212 190h24v28h-24zM284 190h24v28h-24z" /></g></g>
      <g><path d="M52 322v-34" stroke="#1f5f52" strokeWidth="7" strokeLinecap="round" /><circle cx="52" cy="262" r="30" fill="#2a7f6c" /><circle cx="40" cy="254" r="12" fill="#4b9c89" /><path d="M474 322v-30" stroke="#1f5f52" strokeWidth="7" strokeLinecap="round" /><circle cx="474" cy="268" r="26" fill="#2a7f6c" /><circle cx="464" cy="262" r="10" fill="#4b9c89" /></g>
      <g><rect x="86" y="272" width="124" height="52" rx="12" fill="#3d6fae" /><path d="M98 282h22v17H98zM126 282h22v17h-22zM154 282h22v17h-22z" fill="#e3ecf6" /><path d="M184 282h14a8 8 0 0 1 8 8v12h-22z" fill="#e3ecf6" /><path d="M86 306h124" stroke="#ffffff" strokeWidth="4" /><circle cx="114" cy="325" r="12" fill="#1b2a25" /><circle cx="114" cy="325" r="5" fill="#dbe3df" /><circle cx="182" cy="325" r="12" fill="#1b2a25" /><circle cx="182" cy="325" r="5" fill="#dbe3df" /></g>
      <g><path d="M420 258l42 46" stroke="#1f5f52" strokeWidth="18" strokeLinecap="round" /><circle cx="382" cy="216" r="58" fill="#ffffff" fillOpacity=".94" stroke="#2a7f6c" strokeWidth="13" /><path d="M356 217l18 19 35-38" fill="none" stroke="#2a7f6c" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" /></g>
    </svg>
  );
}
