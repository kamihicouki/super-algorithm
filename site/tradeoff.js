const slider = document.querySelector('#penalty')
function update() {
  const penalty = Number(slider.value)
  const repeated = 2 * penalty
  document.querySelector('#weight').textContent = penalty
  document.querySelector('#total').textContent = repeated
  document.querySelector('#repeated').style.width = (100 * repeated / 12) + '%'
  document.querySelector('#verdict').textContent = repeated === 4
    ? '同点です。どちらを選んでも合計4点です。'
    : repeated > 4 ? '今回は AC・BD が有利。次回の再ペアを防げます。'
                   : '今回は AB・CD が有利。再ペアの罰点を払っても安くなります。'
}
slider.addEventListener('input',update)
update()
