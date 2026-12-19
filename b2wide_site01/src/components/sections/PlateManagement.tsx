import { ArrowUpRight, ShieldCheck } from 'lucide-react';
import { commercialHref } from '@/lib/commercial';
import { useLocale } from '@/lib/locale';
import styles from './PlateManagement.module.css';

/** Shows the B2WIDE change panel, where a plate's destination is swapped (illustrative data). */
export function PlateManagement() {
  const { t } = useLocale();
  return <section id="plate-management" data-home-experience="plate-management" aria-labelledby="plate-management-title" className={styles.section}>
    <div className={styles.container}>
      <div className={styles.copy}>
          <h2 id="plate-management-title">{t('Mudou de destino? Sua placa acompanha.')}</h2>
            <p>{t('Precisa de outro destino para sua placa? Fale com a B2WIDE no WhatsApp para conferir as opções disponíveis.')}</p>
          <a href={commercialHref(t('Olá! Quero trocar o link da minha placa.'))} target="_blank" rel="noopener noreferrer" className="btn-primary-nex">{t('Trocar o link da minha placa')} <ArrowUpRight size={17} aria-hidden="true" /></a>
      </div>
        <div className={styles.preview} data-journey-visual role="img" aria-label={t('Painel de alteração da B2WIDE trocando o destino da placa para o WhatsApp')}>
          <div className={styles.panelTop}>
            <span className={styles.wordmark} aria-hidden="true"><span>b2</span><b>wide</b></span>
            <span className={styles.pill}>{t('Minha placa')}</span>
            <span className={styles.ghostButton}>{t('Sair')}</span>
          </div>
          <div className={styles.panelBody}>
            <div className={styles.card}>
              <p className={styles.muted}>{t('Olá, Café Jardim! Sua placa abre:')}</p>
              <p className={styles.destNow}>cafejardim.com.br/cardapio</p>
              <p className={styles.muted}>{t('Última alteração: 02/12/2026, 10:24')}</p>
            </div>
            <div className={styles.card}>
              <h3 className={styles.cardTitle}>{t('Mudar destino')}</h3>
              <div className={styles.tabs}>
                <span>{t('Site / link')}</span>
                <span className={styles.tabActive}>WhatsApp</span>
                <span>Instagram</span>
                <span>{t('Telefone')}</span>
              </div>
              <span className={styles.label}>{t('Número com DDD')}</span>
              <span className={`${styles.field} ${styles.fieldFocus}`}>(11) 98765-4321<span className={styles.caret} /></span>
              <span className={styles.label}>{t('Mensagem inicial (opcional)')}</span>
              <span className={`${styles.field} ${styles.placeholder}`}>{t('Olá! Vim pela placa')}</span>
              <p className={styles.willOpen}>{t('Vai abrir:')} https://wa.me/5511987654321</p>
              <span className={styles.saveButton}>{t('Salvar novo destino')}</span>
            </div>
          </div>
          <div className={styles.previewFoot}><ShieldCheck size={16} aria-hidden="true" /> {t('Painel B2WIDE · exemplo ilustrativo')}</div>
        </div>
    </div>
  </section>;
}
