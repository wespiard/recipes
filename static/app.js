const $ = s => document.querySelector(s)
const all = s => [...document.querySelectorAll(s)]
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js')
if ($('#search')) {
  function filter() {
    const category = $('nav [aria-pressed=true]').textContent
    const terms = $('#search').value.toLowerCase().trim().split(/\s+/)
    for (const entry of all('.entry')) {
      const text = (entry.textContent+' '+entry.dataset.text).toLowerCase()
      entry.hidden = (category !== 'All' && category !== entry.dataset.category) || !terms.every(t => text.includes(t))
    }
    $('#empty').hidden = !!$('.entry:not([hidden])')
  }
  for (const button of all('nav button')) button.onclick = () => {
    for (const b of all('nav button')) b.ariaPressed = String(b === button)
    filter()
  }
  $('#search').oninput = filter
  filter()
} else {
  let scale = 1
  const ref = $('#reference'), amount = $('#amount'), base = $('#basis')
  const fmt = v => String(+v.toFixed(v < 0.01 ? 4 : 2))
  function oz(g) {
    const value = g/28.349523125
    return g>=100 && Math.abs(value-Math.round(value))<0.018 ? Math.round(value) : value
  }
  const weight = $('#weight')
  if (weight) {
    weight.value = localStorage.getItem('weightUnit') === 'oz' ? 'oz' : 'g'
    weight.onchange = () => {
      localStorage.setItem('weightUnit', weight.value)
      render()
    }
  }
  function referenceAmount() {
    const value = Number(ref.value)
    return weight?.value === 'oz' && ref.selectedOptions[0].dataset.unit === 'g' ? oz(value) : value
  }
  function weights(q, factor) {
    const numbers = q.split('–').map(Number)
    const grams = numbers.map(x => fmt(x*factor)).join('–')+' g'
    const ounces = numbers.map(x => fmt(oz(x)*factor)).join('–')+' oz'
    return weight?.value === 'oz' ? [ounces, grams] : [grams, ounces]
  }
  function render(editing=false) {
    for (const option of ref?.options ?? []) {
      if (option.dataset.unit === 'g') {
        option.textContent = option.textContent.replace(/[(](g|oz)[)]$/, '('+weight.value+')')
      }
    }
    if (amount && !editing) amount.value = fmt(scale * referenceAmount())
    for (const b of all('[data-x]')) b.ariaPressed = String(scale === Number(b.dataset.x))
    if (base) {
      const [primary, secondary] = weights(base.dataset.base, scale)
      base.textContent = 'Total cheese · '+primary+' ('+secondary+')'
    }
    for (const b of all('[data-q]')) {
      const {q,unit,fixed} = b.dataset
      if (!q) continue
      const factor = fixed ? 1 : scale
      if (unit !== 'g') {
        b.textContent = q.split('–').map(x => fmt(Number(x)*factor)).join('–')+' '+unit
      } else {
        const [primary, secondary] = weights(q, factor)
        b.textContent = primary
        const em = document.createElement('em')
        em.textContent = ' ('+secondary+')'
        b.append(em)
        if (!fixed && $('#percent')?.checked) b.append(' · '+fmt(100*Number(q)/base.dataset.base)+'%')
      }
    }
  }
  for (const b of all('[data-x]')) b.onclick = () => { scale = Number(b.dataset.x); render() }
  if (ref && amount) {
    amount.oninput = () => {
      if (amount.validity.valid && amount.valueAsNumber>0) {
        scale = amount.valueAsNumber/referenceAmount()
        render(true)
      }
    }
    amount.onblur = () => render()
    ref.onchange = () => render()
  }
  if (base) $('#percent').onchange = () => render()
  render()
  const boxes = all('.row input')
  const key = 'prep:'+location.pathname
  const save = () => localStorage.setItem(key,JSON.stringify(boxes.map(b=>b.checked)))
  boxes.forEach((b,i)=>{
    b.checked = JSON.parse(localStorage.getItem(key)||'[]')[i] || false
    b.onchange = save
    b.parentNode.onclick = e => { if (!e.target.closest('a,input')) b.click() }
  })
  $('#reset').onclick = () => { boxes.forEach(b=>b.checked=false);save() }
  let index=0, focus=false
  const steps = all('article'), [prev,next] = all('#pager button')
  function show() {
    document.body.classList.toggle('focus',focus)
    steps.forEach((step,i)=>step.hidden = focus && index!==i)
    $('#pager').hidden = !focus
    $('#cook').textContent = focus?'Exit cooking mode':'Cooking mode'
    prev.disabled = index===0
    next.textContent = index===steps.length-1?'Finish':'Next →'
    if (focus) window.scrollTo(0,0)
    else $('#method').scrollIntoView()
  }
  $('#cook').onclick = () => { focus=!focus; show() }
  prev.onclick = () => { index--;show() }
  next.onclick = () => { if (++index===steps.length) { index=0;focus=false } show() }
  const awake=$('#awake')
  if ('wakeLock' in navigator) {
    let lock
    awake.hidden=false
    awake.onclick = async () => {
      if (lock) return lock.release()
      try {
        lock=await navigator.wakeLock.request('screen')
        awake.textContent='Awake ✓'
        lock.onrelease=()=>{ lock=null; awake.textContent='Keep awake' }
      } catch { awake.textContent='Unavailable' }
    }
  }
}
