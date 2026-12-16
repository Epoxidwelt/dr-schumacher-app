// Interne Gedankenstütze im Branchenmenü und im Kundenbesuch.
(() => {
'use strict';
function klinikGespraechstipp(branche) {
  if (state.customerMode || inMesseContext() || !can('sales') || state.activeProfile !== 'sales' ||
      !isKlinikBranche(branche) || /tier/i.test(branche)) return '';
  return `<details class="tip-box">
    <summary><span>💡 Tipp für den Klinikbesuch</span><small>Gespräch mit Einkauf oder Hygiene vorbereiten</small></summary>
    <p>Erst den aktuellen Ablauf und die offene Frage klären. Dann den passenden Nutzen belegen und einen nächsten Schritt vereinbaren.</p>
    <p><strong>Einkauf:</strong> „Was kostet eine vollständige Anwendung bei Ihnen heute?“ Nettokosten pro Anwendung vergleichen; eine Ersparnis erst nennen, wenn sie sich aus den Zahlen ergibt.</p>
    <p><strong>Hygiene:</strong> „Wie läuft das heute bei Ihnen ab, und wo hakt es?“ Den konkreten Einsatz, den Hygieneplan und die Produktnachweise abgleichen.</p>
    <p><small>Beispiel DECONTAMAN PRE WASH: Beim Einkauf die Kosten pro Waschung rechnen. Bei der Hygiene klären, ob es um präoperative Patientenwaschung oder den Waschschritt bei der MRSA-Dekolonisation geht. Keine Senkung der Infektionsrate versprechen.</small></p>
  </details>`;
}

const originalTippsBanner = tippsBanner;
tippsBanner = function () {
  const html = originalTippsBanner();
  const tipp = klinikGespraechstipp(state.aktBranche);
  return tipp && html.endsWith('</section>') ? html.slice(0, -10) + tipp + '</section>' : html;
};

const originalAcqScreenInner = acqScreenInner;
acqScreenInner = function () {
  const html = originalAcqScreenInner();
  if (state.acq.step !== 'adresse') return html;
  const tipp = klinikGespraechstipp(state.acq.branche);
  return tipp ? html.replace('<section class="advisor-card">', tipp + '<section class="advisor-card">') : html;
};

const originalOccasionPrompt = occasionPromptModal;
occasionPromptModal = function () {
  const html = originalOccasionPrompt();
  if (!state.summaryKundenbesuch || state.summaryStep !== 'kundentyp') return html;
  const tipp = klinikGespraechstipp(state.summaryBranche || state.aktBranche);
  return tipp ? html.replace('<div class="modal-choices">', tipp + '<div class="modal-choices">') : html;
};

render();
})();
