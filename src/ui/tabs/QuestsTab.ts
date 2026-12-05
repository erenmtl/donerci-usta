// ============================================================================
// 🎯 GÖREVLER VE BAYİLEŞME YETKİ PANELİ SEKMESİ (QuestsTab.ts)
// ============================================================================

import type { GameEngine } from '../../core/GameEngine.ts';
import { QuestSystem } from '../../core/QuestSystem.ts';
import { I18n } from '../../core/i18n.ts';

export class QuestsTab {
  private static activeFilter: 'tumu' | 'yetki' | 'ozel' = 'tumu';

  public static render(container: HTMLElement, engine: GameEngine): void {
    const st = engine.state;
    const netWorth = engine.getNetWorth();
    QuestSystem.evaluateQuests(st, netWorth);
    const allStatuses = QuestSystem.getAllQuestStatuses(st, netWorth);

    const completedCount = allStatuses.filter((q) => q.completed).length;
    const sideStatuses = allStatuses.filter((q) => q.def.isSideQuest);
    const sideDone = sideStatuses.filter((q) => q.completed).length;
    const tiers = [1, 2, 3, 4, 5];

    const catLabels: Record<string, string> = {
      mutfak: '🍽️ Mutfak & Salon',
      esnaf: '🤝 Esnaf & Konsey',
      rekabet: '⚔️ Rekabet',
      yonetim: '👔 Kadro & Yönetim',
      aile: '❤️ Aile & Miras',
      holding: '🏛️ Holding & Prestij'
    };

    container.innerHTML = `
      <div class="panel-scroll">
        <div class="section-title">
          <div>
            <h2>🎯 Görevler, Özel Ustalık Hedefleri & Şube Yetki Kademeleri</h2>
            <p style="font-size:0.84rem;color:var(--text-secondary);font-weight:600;">
              Yeni şube yetkilerini kademe görevleriyle açın; mutfak, esnaf, rekabet, aile ve holding görevleriyle ekstra nakit ve marka itibarı kazanın!
            </p>
          </div>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            <span class="badge badge-info">Tamamlanan: ${completedCount} / ${allStatuses.length}</span>
            <span class="badge badge-success">Açık Şube Yetkisi: Maks. ${st.quests.maxAllowedBranches === 99 ? 'Sınırsız' : st.quests.maxAllowedBranches} Şube</span>
          </div>
        </div>

        <div class="sub-tabs" style="margin-bottom:14px;">
          <button class="sub-tab-btn ${this.activeFilter === 'tumu' ? 'active' : ''}" data-quest-filter="tumu">📋 Tümü (${allStatuses.length})</button>
          <button class="sub-tab-btn ${this.activeFilter === 'yetki' ? 'active' : ''}" data-quest-filter="yetki">🔓 Şube Yetki Kademeleri (14)</button>
          <button class="sub-tab-btn ${this.activeFilter === 'ozel' ? 'active' : ''}" data-quest-filter="ozel">🌟 Özel Ustalık & Holding (${sideDone}/${sideStatuses.length})</button>
        </div>

        ${
          this.activeFilter !== 'yetki'
            ? `
          <div class="game-card" style="margin-bottom:16px;border-color:var(--emerald);">
            <div class="card-head">
              <div>
                <span class="card-kicker">🌟 ÇEŞİTLENDİRİLMİŞ KARİYER & EK ÖDÜL GÖREVLERİ (HER AN TAMAMLANABİLİR)</span>
                <div class="card-title">Mutfak, Esnaf, Rekabet, Aile & Holding Görevleri</div>
              </div>
              <span class="badge badge-success">${sideDone} / ${sideStatuses.length} Tamamlandı</span>
            </div>
            <div class="card-grid" style="grid-template-columns:repeat(auto-fill,minmax(275px,1fr));">
              ${sideStatuses
                .map((qs) => {
                  const scaledReward = Math.round(qs.def.rewardCash * st.finance.inflationIndex);
                  const catBadge = qs.def.category ? catLabels[qs.def.category] || '' : '';
                  return `
                    <div style="background:var(--bg-row);border:1px solid ${
                      qs.completed ? 'rgba(56,211,159,0.45)' : 'var(--border-color)'
                    };border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:7px;">
                      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px;">
                        <div>
                          ${catBadge ? `<div style="font-size:0.68rem;font-weight:800;color:var(--sky);margin-bottom:2px;">${catBadge}</div>` : ''}
                          <div style="font-weight:800;font-size:0.9rem;">${qs.def.icon} ${qs.def.title}</div>
                        </div>
                        <span class="badge ${qs.completed ? 'badge-success' : 'badge-info'}">
                          ${qs.completed ? '✓ Tamam' : `%${qs.progressPct}`}
                        </span>
                      </div>
                      <div style="font-size:0.78rem;color:var(--text-secondary);">${qs.def.description}</div>
                      <div class="progress-bar">
                        <div class="progress-fill ${qs.completed ? 'good' : 'warn'}" style="width:${qs.progressPct}%"></div>
                      </div>
                      <div style="display:flex;justify-content:space-between;align-items:center;font-size:0.75rem;font-family:'JetBrains Mono',monospace;">
                        <span>${qs.currentValue.toLocaleString('tr-TR')} / ${qs.targetValue.toLocaleString('tr-TR')}</span>
                        <span style="color:var(--emerald);font-weight:800;">+${scaledReward.toLocaleString('tr-TR')} ₺ • +${qs.def.rewardBrandRep}★</span>
                      </div>
                    </div>
                  `;
                })
                .join('')}
            </div>
          </div>
        `
            : ''
        }

        ${
          this.activeFilter !== 'ozel'
            ? tiers
                .map((tierNum) => {
                  const tierQuests = allStatuses.filter((q) => !q.def.isSideQuest && q.def.tier === tierNum);
                  if (tierQuests.length === 0) return '';
                  const tierTitle = tierQuests[0].def.tierTitle;
                  const doneInTier = tierQuests.filter((q) => q.completed).length;
                  const isTierUnlocked = tierNum <= st.quests.currentTier;
                  const isTierAllDone = doneInTier === tierQuests.length;

                  return `
                    <div class="game-card" style="margin-bottom:16px;${isTierAllDone ? 'border-color:var(--emerald);' : isTierUnlocked ? 'border-color:var(--accent-secondary);' : 'opacity:0.68;'}">
                      <div class="card-head">
                        <div>
                          <span class="card-kicker">${isTierAllDone ? '✓ KADEME TAMAMLANDI' : isTierUnlocked ? '🔥 AKTİF GÖREV KADEMESİ' : '🔒 KİLİTLİ KADEME'}</span>
                          <div class="card-title">${tierTitle}</div>
                        </div>
                        <span class="badge ${isTierAllDone ? 'badge-success' : isTierUnlocked ? 'badge-warning' : 'badge-neutral'}">
                          ${doneInTier} / ${tierQuests.length} Görev Tamamlandı
                        </span>
                      </div>

                      <div class="card-grid" style="grid-template-columns:repeat(auto-fill,minmax(275px,1fr));">
                        ${tierQuests
                          .map((qs) => {
                            const scaledReward = Math.round(qs.def.rewardCash * st.finance.inflationIndex);
                            return `
                              <div style="background:var(--bg-row);border:1px solid ${
                                qs.completed ? 'rgba(56,211,159,0.45)' : 'var(--border-color)'
                              };border-radius:10px;padding:13px;display:flex;flex-direction:column;gap:8px;">
                                <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
                                  <div style="font-weight:800;font-size:0.92rem;">${qs.def.icon} ${qs.def.title}</div>
                                  <span class="badge ${qs.completed ? 'badge-success' : qs.locked ? 'badge-neutral' : 'badge-info'}">
                                    ${qs.completed ? '✓ Tamam' : qs.locked ? '🔒 Kilitli' : `%${qs.progressPct}`}
                                  </span>
                                </div>
                                <div style="font-size:0.79rem;color:var(--text-secondary);">${qs.def.description}</div>

                                <div class="progress-bar">
                                  <div class="progress-fill ${qs.completed ? 'good' : 'warn'}" style="width:${qs.progressPct}%"></div>
                                </div>

                                <div style="display:flex;justify-content:space-between;align-items:center;font-size:0.76rem;font-family:'JetBrains Mono',monospace;">
                                  <span>İlerleme: <strong>${qs.currentValue.toLocaleString('tr-TR')} / ${qs.targetValue.toLocaleString('tr-TR')}</strong></span>
                                  <span style="color:var(--emerald);font-weight:800;">+${scaledReward.toLocaleString('tr-TR')} ₺ & +${qs.def.rewardBrandRep}★</span>
                                </div>
                              </div>
                            `;
                          })
                          .join('')}
                      </div>
                    </div>
                  `;
                })
                .join('')
            : ''
        }
      </div>
    `;

    container.querySelectorAll('[data-quest-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeFilter = ((btn as HTMLElement).getAttribute('data-quest-filter') as any) || 'tumu';
        this.render(container, engine);
      });
    });

    I18n.translateDOM(container);
  }
}
