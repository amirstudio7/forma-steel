/* contact form: local confirmation only, nothing is transmitted */
(function(){
  var f = document.getElementById('contactForm');
  if(!f) return;
  f.addEventListener('submit', function(e){
    e.preventDefault();
    var n = document.getElementById('cNote');
    var ref = 'MSG-' + Date.now().toString(36).toUpperCase().slice(-6);
    if(n){ n.hidden = false; n.style.color = 'var(--blue)';
      n.textContent = (document.documentElement.lang === 'ar'
        ? 'تم تسجيل رسالتك محليًا برقم ' + ref + '. لا يوجد إرسال فعلي في هذه النسخة الثابتة.'
        : 'Your message was recorded locally as ' + ref + '. Nothing is actually sent in this static build.'); }
    f.reset();
  });
})();
