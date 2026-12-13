// Davet karşılama: uygulama yüklüyse iOS bu adresi doğrudan uygulamada açar
// (Universal Link). Bu sayfa yalnızca uygulama yokken görünür.
(function () {
  var SUPABASE_URL = 'https://nhudzbfnqehbafjvbwhr.supabase.co';
  // Herkese açık anahtar; veriyi RLS korur.
  var SUPABASE_KEY = 'sb_publishable_aVpNqfE6MM1r_GIevD7FNg_e_PAir4X';
  // TestFlight herkese açık bağlantısı hazır olunca buraya yazılır.
  var TESTFLIGHT_URL = '';

  var parcalar = location.pathname.split('/').filter(Boolean);
  var jeton = parcalar[0] === 'davet' ? decodeURIComponent(parcalar[1] || '') : '';

  var baslik = document.getElementById('baslik');
  var aciklama = document.getElementById('aciklama');
  var ac = document.getElementById('ac');
  var yukle = document.getElementById('yukle');

  if (TESTFLIGHT_URL) {
    yukle.href = TESTFLIGHT_URL;
    yukle.textContent = "iPhone'a yükle";
    yukle.removeAttribute('aria-disabled');
  }

  function gecersiz(mesaj) {
    baslik.textContent = 'Bu davet artık geçerli değil';
    aciklama.textContent =
      mesaj || 'Projeye zaten katıldıysan uygulamada açabilirsin. Değilse seni davet eden kişiden yeni bir bağlantı iste.';
  }

  if (!jeton) {
    gecersiz('Bağlantı eksik görünüyor.');
    ac.setAttribute('aria-disabled', 'true');
    return;
  }

  ac.href = 'pensumo://davet/' + encodeURIComponent(jeton);

  fetch(SUPABASE_URL + '/rest/v1/rpc/invitation_preview', {
    method: 'POST',
    headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_token: jeton }),
  })
    .then(function (r) {
      if (!r.ok) throw new Error(String(r.status));
      return r.json();
    })
    .then(function (satirlar) {
      var d = satirlar && satirlar[0];
      if (!d || !d.is_valid) return gecersiz();
      var kim = d.inviter_name || 'Bir arkadaşın';
      baslik.textContent = kim + ' seni ' + d.project_name + ' projesine davet etti';
      aciklama.textContent = 'PENSUMO, arkadaşlarınla paylaştığın basit iş takip uygulaması.';
      document.title = d.project_name + ' · PENSUMO daveti';
    })
    .catch(function () {
      baslik.textContent = 'Seni bir projeye davet ettiler';
      aciklama.textContent = 'Daveti görmek için uygulamayı aç.';
    });
})();
