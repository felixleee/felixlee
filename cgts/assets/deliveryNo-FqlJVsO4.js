const _=30,i=/[ᄀ-ᇿ㄰-㆏ꥠ-꥿가-퟿ﾠ-ￜ]/,o=/[\s​﻿]/;const r=t=>t?t.length<=30&&!i.test(t)&&!o.test(t):!0,l=t=>{const n=t.filter(e=>!r(e.deliveryno));if(n.length===0)return null;const s=n.slice(0,5).map(e=>`${e.ptno??""}: "${e.deliveryno}"`);return n.length>5&&s.push(`… (${n.length})`),s.join(`
`)};export{_ as D,l as g};
