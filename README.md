# My Planner — versione iniziale

My Planner è una PWA (web app installabile) con:
- accesso tramite account;
- attività settimanali e checklist;
- creazione/eliminazione di attività;
- note sincronizzate;
- interfaccia responsive per iPhone e PC;
- cache offline dell'interfaccia.

## 1. Crea il database gratuito su Supabase
1. Vai su https://supabase.com/ e crea un progetto.
2. Apri **SQL Editor** nel progetto.
3. Incolla ed esegui tutto il contenuto di `schema.sql`.
4. Vai in **Project Settings → API** (o Connect).
5. Copia Project URL e la chiave pubblica `anon` / `publishable`.
6. Apri `config.js` e inserisci i due valori. Non usare mai `service_role` o una chiave segreta nel browser.

## 2. Impostazione account
In Supabase vai in **Authentication → URL Configuration**:
- aggiungi l'indirizzo pubblico del sito tra gli URL consentiti dopo averlo pubblicato.
Per test iniziale puoi disattivare temporaneamente la conferma email in Authentication → Providers → Email; per un uso reale è preferibile lasciarla attiva e usare un indirizzo email a cui hai accesso.

## 3. Pubblica gratis con GitHub Pages
1. Crea un account GitHub (se non ne hai uno) e un nuovo repository, ad esempio `my-planner`.
2. Carica tutti i file di questa cartella nella radice del repository.
3. Apri **Settings → Pages**.
4. In **Build and deployment**, seleziona **Deploy from a branch**, branch `main`, cartella `/ (root)`, quindi Save.
5. Attendi la pubblicazione. GitHub mostrerà un URL HTTPS del tipo `https://TUO-USERNAME.github.io/my-planner/`.
6. Aggiungi questo URL anche in Supabase → Authentication → URL Configuration → Redirect URLs.

## 4. Installazione su iPhone
1. Apri l'URL pubblicato con **Safari**.
2. Premi Condividi.
3. Scegli **Aggiungi alla schermata Home**.
4. Attiva **Apri come app web** se viene mostrato.
5. Premi Aggiungi.

## 5. Notifiche: limite di questa prima versione
Questa versione chiede il permesso per mostrare una notifica di prova. I promemoria programmati mentre l'app è chiusa NON sono ancora attivi. Per le notifiche push affidabili serve aggiungere Web Push: generazione VAPID, salvataggio delle subscription e un servizio server-side schedulato (per esempio una Supabase Edge Function più un sistema di pianificazione). Non basta GitHub Pages o un timer JavaScript nel browser.

## 6. Widget
La PWA può essere aggiunta alla Home come icona, ma non può creare i widget nativi iOS di WidgetKit. Possiamo in seguito valutare un widget web/una scorciatoia, ma non sarà equivalente a un widget nativo.

## Note
- I dati di attività e note sono online e sincronizzati dopo l'accesso allo stesso account.
- Non condividere mai la chiave `service_role`.
- Il progetto usa la chiave pubblica Supabase e protegge le righe con Row Level Security.
