import { App } from "./components/Wizard";
import { I18nProvider } from "./i18n/i18n";
import styles from "./page.module.css";

export default function Home() {
  return (
    <div className={styles.page}>
      <main className={styles.main}>
        <I18nProvider>
          <App />
        </I18nProvider>
      </main>
    </div>
  );
}
