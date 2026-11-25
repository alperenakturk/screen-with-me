document.getElementById('b').addEventListener('click', () => {
  navigator.mediaDevices.getUserMedia({ audio: true })
    .then((st) => { st.getTracks().forEach((t) => t.stop()); document.getElementById('s').textContent = 'allowed ✓'; })
    .catch((e) => { document.getElementById('s').textContent = 'error: ' + e.name; });
});
