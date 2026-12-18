(() => {
  'use strict';
  const party = window.PARTY;
  const $ = (id) => document.getElementById(id);
  const form = $('rsvp-form');
  const sticky = document.querySelector('.mobile-rsvp');

  // ---------- botão fixo do celular ----------
  let rsvpInView = false;
  function syncSticky() {
    if (!sticky) return;
    const keyboardOpen = window.visualViewport && window.innerHeight - window.visualViewport.height > 140;
    sticky.classList.toggle('hidden', rsvpInView || !!document.querySelector('dialog[open]') || !!keyboardOpen);
  }

  // ---------- "faltam X dias" ----------
  const partyTime = new Date(party.dateISO).getTime();
  function updateDaysLeft() {
    const el = $('faltam');
    if (!el) return;
    const days = Math.ceil((partyTime - Date.now()) / 86400000);
    if (days > 1) el.textContent = `Faltam ${days} dias para a festa ✧`;
    else if (days === 1) el.textContent = 'É amanhã! ✧';
    else if (Date.now() - partyTime < 86400000) el.textContent = 'O grande dia chegou! ✧';
    else el.textContent = '';
  }
  updateDaysLeft();
  window.setInterval(updateDaysLeft, 60000);

  // ---------- salvar na agenda (.ics) ----------
  const escapeICS = (value) => String(value).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  const icsDate = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  function calendarContents() {
    const start = new Date(party.dateISO);
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Ana Julia//Convite 5 anos//PT-BR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
      'BEGIN:VEVENT', 'UID:ana-julia-5-anos-20270109@jardim-de-fatima', `DTSTAMP:${icsDate(new Date())}`, `DTSTART:${icsDate(start)}`,
      `SUMMARY:${escapeICS('5 anos da Ana Júlia')}`, `LOCATION:${escapeICS(party.venue + ' — ' + party.address)}`,
      `DESCRIPTION:${escapeICS(`Vamos celebrar os 5 anos da Ana Júlia sob o manto de Nossa Senhora de Fátima. Início às ${party.timeLabel} (horário de Brasília).`)}`,
      'END:VEVENT', 'END:VCALENDAR'].join('\r\n') + '\r\n';
  }
  $('calendar-download').addEventListener('click', () => {
    const url = URL.createObjectURL(new Blob([calendarContents()], { type: 'text/calendar;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url; link.download = 'ana-julia-5-anos.ics'; link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  // ---------- diálogo ----------
  function openDialog(dialog) { dialog.showModal(); document.body.classList.add('modal-open'); syncSticky(); }
  document.querySelectorAll('dialog').forEach((dialog) => {
    dialog.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => { document.body.classList.remove('modal-open'); syncSticky(); });
    dialog.addEventListener('click', (event) => {
      if (event.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
    });
  });

  async function copyText(value, status) {
    try { await navigator.clipboard.writeText(value); status.textContent = 'Copiado com carinho!'; }
    catch { status.textContent = 'Não foi possível copiar automaticamente. Selecione e copie o texto.'; }
  }

  // ---------- confirmação de presença ----------
  function updateAttendance() {
    $('guest-counts').hidden = form.elements.attendance.value === 'no';
    $('form-error').textContent = '';
  }
  form.querySelectorAll('[name="attendance"]').forEach((radio) => radio.addEventListener('change', updateAttendance));

  let confirmationMessage = '';
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    $('form-error').textContent = '';
    const guestName = $('guest-name').value.trim();
    if (!guestName) {
      $('form-error').textContent = 'Conte seu nome para prepararmos sua mensagem.';
      $('guest-name').focus(); return;
    }
    const attending = form.elements.attendance.value === 'yes';
    const adults = Number($('adults').value);
    const children = Number($('children').value);
    if (attending && adults + children === 0) {
      $('form-error').textContent = 'Informe pelo menos uma pessoa para confirmar a presença.';
      $('adults').focus(); return;
    }
    const note = $('guest-message').value.trim();
    const lines = [
      `Olá! Sou ${guestName}.`, '',
      attending ? 'Vou celebrar os 5 anos da Ana Júlia! 💙' : 'Infelizmente não poderei ir aos 5 anos da Ana Júlia. Envio todo o meu carinho! 💙',
      `Festa: ${party.dateLabel}, às ${party.timeLabel}, no ${party.venue}.`,
      ...(attending ? [`Adultos: ${adults}`, `Crianças: ${children}`, `Total: ${adults + children} pessoa(s)`] : []),
      ...(note ? ['', `Recadinho: ${note}`] : [])
    ];
    confirmationMessage = lines.join('\n');
    $('confirmation-preview').textContent = confirmationMessage;
    $('confirmation-status').textContent = '';
    $('send-whatsapp').href = `https://wa.me/${party.whatsapp}?text=${encodeURIComponent(confirmationMessage)}`;
    openDialog($('confirmation-dialog'));
  });
  $('copy-confirmation').addEventListener('click', () => copyText(confirmationMessage, $('confirmation-status')));

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => { rsvpInView = entry.isIntersecting; syncSticky(); }, { threshold: .05 }).observe($('presenca'));
  }
  window.visualViewport?.addEventListener('resize', syncSticky);
  window.addEventListener('pageshow', syncSticky);
})();
