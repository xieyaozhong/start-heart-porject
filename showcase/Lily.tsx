import { pagesBase, labUrl } from "../app/components/deployment";
import LilySystemExperience from "../app/gift/lily-chen/LilySystemExperience";
import styles from "../app/gift/lily-chen/lily.module.css";

export default function Lily() {
  return <main className={styles.page}>
    <header className={styles.header}>
      <a className={styles.brand} href={pagesBase + "/"}>
        <span>N</span><div><b>NOCTUA</b><small>Return to the atlas</small></div>
      </a>
      <div className={styles.edition}>LILIUM AETERNUM · NOCTUA-LILY-0724</div>
    </header>
    <section className={styles.hero}>
      <LilySystemExperience />
      <div className={styles.heroContent}>
        <p>NOCTUA-LILY-0724 · FOR LILY CHEN</p>
        <h1>Lilium Aeternum</h1>
        <blockquote>“May every orbit remind you that the most meaningful journeys always find their way back to what matters.”</blockquote>
        <span>A birthday dedication from Xie Yao Zhong</span>
        <div className={styles.heroActions}>
          <a className={styles.primaryAction} href={labUrl + "/gift/lily-chen"}>Open the original dedication</a>
          <a className={styles.secondaryAction} href={pagesBase + "/#observatory"}>Explore more worlds</a>
        </div>
      </div>
    </section>
    <aside className={styles.integrityNote}>
      <b>MODEL NOTES</b>
      <p>These four worlds are a simulation, not a confirmed discovery. Surface textures adapted from <a href="https://www.solarsystemscope.com/textures/">Solar System Scope</a> under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.</p>
    </aside>
  </main>;
}
