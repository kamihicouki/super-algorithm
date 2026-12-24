const button = document.querySelector('#split')
button.addEventListener('click',()=>{
  const on = button.getAttribute('aria-pressed') !== 'true'
  button.setAttribute('aria-pressed', String(on))
  button.textContent = on ? '人数だけで見積もる' : 'Aさんを区別する'
  document.querySelector('#capacity').textContent = on ? 'Aの枠は1人。残り2面は別の人で組む。' : '3人分の枠を誰でも使えると仮定。'
  document.querySelector('#assignment').textContent = on ? 'A −100　／　B 0　／　C 0' : 'A −100　／　A −100　／　A −100'
  document.querySelector('#score').textContent = on ? '合計 −100　成立' : '下界 −300　Aが重複'
})
