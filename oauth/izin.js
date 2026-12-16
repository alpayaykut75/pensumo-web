// Pensumo OAuth izin sayfası: Claude, ChatGPT gibi yardımcılar Pensumo'ya bağlanırken Supabase Auth
// kullanıcıyı buraya ?authorization_id=… ile gönderir. Giriş (e-posta kodu) → izin → yardımcıya dönüş.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.120.0';

const SUPABASE_URL = 'https://nhudzbfnqehbafjvbwhr.supabase.co';
const SUPABASE_KEY = 'sb_publishable_aVpNqfE6MM1r_GIevD7FNg_e_PAir4X';
const db = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true, detectSessionInUrl: false } });

const $ = (id) => document.getElementById(id);
const BOLUMLER = ['yukleniyor', 'eposta-adimi', 'kod-adimi', 'izin-adimi', 'hata-adimi'];
function goster(id) {
  for (const b of BOLUMLER) $(b).hidden = b !== id;
}
function hataGoster(alan, mesaj) {
  $(alan).textContent = mesaj;
  $(alan).hidden = !mesaj;
}
function hataSayfasi(mesaj) {
  $('hata-metni').textContent = mesaj;
  goster('hata-adimi');
}

const yetkiKimligi = new URLSearchParams(location.search).get('authorization_id');
let eposta = '';

async function izinAdimi() {
  goster('yukleniyor');
  const { data, error } = await db.auth.oauth.getAuthorizationDetails(yetkiKimligi);
  if (error) {
    hataSayfasi('Bağlantı isteği bulunamadı ya da süresi doldu. Bağlandığın uygulamaya dönüp yeniden dene.');
    return;
  }
  // Daha önce izin verilmiş: doğrudan geri dön.
  if (!('authorization_id' in data)) {
    location.replace(data.redirect_url);
    return;
  }
  const ad = data.client?.name || 'Bir uygulama';
  $('istemci').textContent = ad;
  $('istemci2').textContent = ad;
  $('hesap').textContent = `Hesap: ${data.user?.email ?? ''}`;
  goster('izin-adimi');
}

async function karar(onay) {
  for (const d of ['izin-ver', 'reddet', 'cikis']) $(d).disabled = true;
  hataGoster('izin-hatasi', '');
  const { data, error } = onay
    ? await db.auth.oauth.approveAuthorization(yetkiKimligi, { skipBrowserRedirect: true })
    : await db.auth.oauth.denyAuthorization(yetkiKimligi, { skipBrowserRedirect: true });
  if (error || !data?.redirect_url) {
    hataGoster('izin-hatasi', 'Kaydedilemedi. Bağlantını kontrol edip yeniden dene.');
    for (const d of ['izin-ver', 'reddet', 'cikis']) $(d).disabled = false;
    return;
  }
  location.replace(data.redirect_url);
}

$('eposta-adimi').addEventListener('submit', async (e) => {
  e.preventDefault();
  eposta = $('eposta').value.trim().toLowerCase();
  hataGoster('eposta-hatasi', '');
  const dugme = e.submitter;
  dugme.disabled = true;
  // Yalnızca var olan hesaplar: hesap Pensumo uygulamasında açılır.
  const { error } = await db.auth.signInWithOtp({ email: eposta, options: { shouldCreateUser: false } });
  dugme.disabled = false;
  if (error) {
    hataGoster(
      'eposta-hatasi',
      /signups not allowed|not found/i.test(error.message)
        ? 'Bu e-postayla bir Pensumo hesabı yok. Önce iPhone’daki Pensumo uygulamasıyla giriş yap.'
        : 'Kod gönderilemedi. Biraz sonra yeniden dene.',
    );
    return;
  }
  $('kod-aciklama').textContent = `${eposta} adresine gelen 6 haneli kodu yaz.`;
  $('kod').value = '';
  goster('kod-adimi');
  $('kod').focus();
});

$('kod-adimi').addEventListener('submit', async (e) => {
  e.preventDefault();
  hataGoster('kod-hatasi', '');
  const dugme = e.submitter;
  dugme.disabled = true;
  const { error } = await db.auth.verifyOtp({ email: eposta, token: $('kod').value.trim(), type: 'email' });
  dugme.disabled = false;
  if (error) {
    hataGoster('kod-hatasi', 'Kod yanlış ya da süresi dolmuş.');
    return;
  }
  izinAdimi();
});

$('baska-eposta').addEventListener('click', () => goster('eposta-adimi'));
$('izin-ver').addEventListener('click', () => karar(true));
$('reddet').addEventListener('click', () => karar(false));
$('cikis').addEventListener('click', async () => {
  await db.auth.signOut();
  goster('eposta-adimi');
});

if (!yetkiKimligi) {
  hataSayfasi('Bu sayfa, Claude ya da ChatGPT gibi bir uygulamayı Pensumo’ya bağlarken açılır.');
} else {
  const { data } = await db.auth.getSession();
  if (data.session) izinAdimi();
  else goster('eposta-adimi');
}
