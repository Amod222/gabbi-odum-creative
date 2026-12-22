const liveSite=['gabbiodumcreative.com','www.gabbiodumcreative.com'].includes(location.hostname)
window.dataLayer=window.dataLayer||[]
function track(event,extra={}){window.dataLayer.push({event,...extra})}
if(liveSite){
 track('gtm.js',{'gtm.start':Date.now()})
 const tag=document.createElement('script')
 tag.src='https://www.googletagmanager.com/gtm.js?id=GTM-NXXB325P'
 document.head.append(tag)
}
const one=s=>document.querySelector(s), all=s=>document.querySelectorAll(s)
const menu=one('#menu'),nav=one('nav')
function toggle(state){menu.setAttribute('aria-expanded',state);nav.classList.toggle('open',state);menu.textContent=state?'×':'☰'}
menu.onclick=()=>toggle(!nav.classList.contains('open'))
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){toggle(false);menu.focus()}})
document.addEventListener('click',e=>{
 if(!menu.contains(e.target))toggle(false)
 const a=e.target.closest('a')
 if(!a)return
 const link_url=a.getAttribute('href')
 if(link_url.endsWith('#contact'))track('collaboration_click',{placement:a.closest('header')?'header':a.closest('footer')?'footer':'body'})
 if(a.closest('nav')||link_url.includes('#'))track('tab_view',{tab:link_url})
 if(link_url.startsWith('mailto:'))track('email_click',{link_url})
 else if(a.hostname==='drive.google.com'||link_url.endsWith('media-kit.pdf'))track('media_kit_download',{link_url})
 else if(link_url.includes('newsletter'))track('newsletter_click',{link_url})
 else if(a.matches('.watch,.project .btn'))track('video_card_click',{link_url})
 else if(a.closest('.social'))track('social_click',{link_url,platform:a.textContent})
})
let slide=0
const slides=[['49000','Gabbi in a blue dress at Disney’s BoardWalk','62%'],['about-beach-girls','Gabbi and her daughters on the beach','45%'],['55139','Gabbi at the carousel','62%']]
all('.switch button').forEach((b,i)=>b.onclick=()=>{
 slide=(slide+(i?1:2))%3
 const [file,alt,pos]=slides[slide],image=one('.cover img')
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)image.animate([{opacity:.5},{opacity:1}],{duration:380})
 image.src='edit/'+file+'.webp';image.alt=alt;image.style.objectPosition=slide===0?'':'50% '+pos
 one('.switch span').textContent='0'+(slide+1)+' / 03'
})
all('.filters button').forEach(btn=>btn.onclick=()=>{
 const key=btn.textContent
 all('.filters button').forEach(b=>b.setAttribute('aria-pressed',b===btn))
 all('[data-group]').forEach(c=>c.hidden=key!=='All'&&key!==c.dataset.group)
 track('tab_view',{tab:key})
})
all('.zoom').forEach(b=>b.onclick=()=>{
 const image=one('.photos + dialog img')
 image.src=b.firstChild.src;image.alt=b.firstChild.alt;one('.photos + dialog').showModal()
})
const endpoints=['https://script.google.com/macros/s/AKfycbyBX3YS7ocqVrOk_DHtg7j2haibLMr2nNl6z2lwobw2OW7cBLrf5p49HidomMue_wB3Jw/exec', 'https://script.google.com/macros/s/AKfycbxJKa1021e7_HJ5T0KbM6liMn3u3ceD2DOe2X4KactmJvXkrzyDfMLJVmNXy9MKdbnR/exec']
all('form').forEach(form=>form.onsubmit=async e=>{
 e.preventDefault()
 const inquiry=form.id==='inquiry-form',out=form.querySelector('output'),btn=form.querySelector('button')
 if(btn.disabled)return
 const data=Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,v.trim()]))
 data.email=data.email.toLowerCase()
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)){out.textContent='Please enter a valid email address.';return}
 if(inquiry&&(!data.name||!data.brand)){out.textContent='Please include your name and company.';return}
 if(inquiry&&['gmail.com','yahoo.com','hotmail.com','outlook.com','icloud.com','aol.com','protonmail.com','live.com','msn.com'].includes(data.email.split('@')[1])){out.textContent='Please use a company email for rates, or email me directly.';return}
 data.source='gabbiodumcreative.com'+(inquiry?' inquiry form':'')
 if(!liveSite){out.textContent='Preview only. Your details passed validation. Nothing was sent.';return}
 btn.disabled=true;out.textContent='Sending…'
 try{
 const r=await fetch(endpoints[inquiry?0:1],{method:'POST',mode:'cors',headers:{'Content-Type':'text/plain'},body:JSON.stringify(data),signal:AbortSignal.timeout(18000)})
 if(!r.ok)throw Error()
 const result=await r.json()
 if(result.error||result.success===false||result.ok===false)throw Error()
 if(inquiry){
 if(typeof result.sent!=='boolean')throw Error()
 track('rate_card_request',{confirmation:result.sent?'sent':'review'})
 out.textContent=result.sent?'Your rate card is on its way. Check your inbox.':'Your request is in review. I’ll follow up by email.'
 }else{
 if(result.ok!==true)throw Error()
 track('newsletter_signup')
 out.textContent='You’re on the list. Thanks for following along!'
 }
 form.reset()
 }catch{out.textContent='I couldn’t confirm delivery. Please email gabbiodumcollabs@gmail.com.'}
 finally{btn.disabled=false}
})

const sign=one('.signature'),motion=one('.signature video')
const minimize=matchMedia('(prefers-reduced-motion: reduce)')

const modal=one('#film-logo')
const logoFilm=one('#film-logo video')
function startIntro(){
 motion.pause()
 modal.showModal()
 logoFilm.currentTime=0
 logoFilm.muted=false
 logoFilm.volume=.55
 logoFilm.play().catch(()=>{})
 track('intro_open')
}
sign.onclick=startIntro
const introButton=one('#intro-play')
if(introButton)introButton.onclick=startIntro
if(modal){
 modal.querySelector('button').onclick=()=>modal.close()
 modal.onclick=e=>{if(e.target===modal)modal.close()}
 logoFilm.onended=()=>modal.close()
 modal.onclose=()=>{logoFilm.pause();logoFilm.currentTime=0}
}
if('IntersectionObserver' in window){
 const observer=new IntersectionObserver(([entry])=>{
 if(entry.isIntersecting&&!minimize.matches&&!modal.open){
 observer.disconnect()
 motion.muted=true
 motion.play().catch(()=>{})
 setTimeout(()=>motion.pause(),4500)
 }
 },{threshold:.55})
 observer.observe(sign)
}
function openBrands(){
 if(location.hash==='#partners'&&one('#partners'))one('#partners').open=true
}
openBrands()
window.addEventListener('hashchange',openBrands)
all('details').forEach(el=>el.addEventListener('toggle',()=>{if(el.open)track('detail_open',{section:el.querySelector('summary').textContent})}))

one('.profile-feed')?.addEventListener('toggle',e=>{
 const el=one('#tiktok-profile')
 if(!e.target.open||el.children.length)return
 el.innerHTML='<blockquote class="tiktok-embed" cite="https://www.tiktok.com/@gabbiodum" data-unique-id="gabbiodum" data-embed-type="creator" style="max-width:720px;min-width:288px" data-embed-from="oembed"><section><a target="_blank" rel="noopener" href="https://www.tiktok.com/@gabbiodum?refer=creator_embed">@gabbiodum</a></section></blockquote>'
 const t=document.createElement('script')
 t.async=true;t.src='https://www.tiktok.com/embed.js';el.append(t)
})
