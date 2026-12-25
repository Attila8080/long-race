const w=require('wordlist-english');const L={};for(const k in w){const m=k.match(/^english(\/british)?\/(\d+)$/);if(m)for(const x of w[k])if(/^[a-z]{4,7}$/.test(x))L[x]=Math.min(L[x]||99,+m[2])}
for(const n of [4,5,6,7]){const c={};for(const x in L)if(x.length===n)c[L[x]]=(c[L[x]]||0)+1;console.log(n,JSON.stringify(c))}
console.log(['colour','favour','grey','pyjamas','tyre','jumper','gravy','biscuit','satsuma'].map(x=>x+L[x]).join())
