document.addEventListener('DOMContentLoaded', () => {
  const mainContent = document.getElementById('main-content');

  // Initialisation de dataLayer si non présent
  window.dataLayer = window.dataLayer || [];

  // Générer un ID unique pour l'utilisateur s'il n'existe pas déjà
  if (!localStorage.getItem('quizUserId')) {
    localStorage.setItem('quizUserId', Math.random().toString(36).substring(2) + Date.now().toString(36));
  }

  // Fonction pour gérer les erreurs
  const handleError = (error) => {
    console.error('Error:', error);
    mainContent.style.opacity = '1';
    alert('Une erreur est survenue. Veuillez réessayer.');
  };

  // Gestionnaire d'événements pour les clics
  document.addEventListener('click', async (event) => {
    const target = event.target;

    // Trouver le bouton le plus proche avec data-action (gestion de la délégation d'événements)
    const actionElement = target.closest('[data-action]');
    if (!actionElement) return;

    // Empêcher le comportement par défaut
    event.preventDefault();

    // Récupérer les données de l'action
    const action = actionElement.dataset.action;
    const answer = actionElement.dataset.answer;

    try {
      // Afficher l'état de chargement
      mainContent.style.opacity = '0.5';

      // Envoyer la requête au serveur avec l'ID utilisateur
      const response = await fetch('https://ai-girlfriend.skillsative.com/action', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'text/html',
          'X-Quiz-User-Id': localStorage.getItem('quizUserId')
        },
        credentials: 'include',
        body: JSON.stringify({ action, answer })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      // Mettre à jour le contenu
      const html = await response.text();
      mainContent.innerHTML = html;

      // 📊 Envoi d'un événement DataLayer pour le clic sur une réponse
      window.dataLayer.push({
        'event': 'quizAnswerClick',
        'quizUserId': localStorage.getItem('quizUserId'),
        'action': action,
        'answer': answer
      });

    } catch (error) {
      handleError(error);
    } finally {
      mainContent.style.opacity = '1';
    }
  });

  // Capture des clics sur les éléments spécifiques
  document.body.addEventListener('click', function (event) {
    var clickedElement = event.target;

    if (clickedElement.tagName === 'A' || clickedElement.tagName === 'BUTTON' || clickedElement.tagName === 'DIV') {
      window.dataLayer.push({
        'event': 'customClick',
        'clickText': clickedElement.textContent.trim() || clickedElement.innerText.trim() || 'Sans texte',
        'clickUrl': clickedElement.href || null,
        'clickId': clickedElement.id || null,
        'clickClass': clickedElement.className || null,
        'clickTagName': clickedElement.tagName
      });
    }
  });

  // Capture de la soumission des formulaires
  document.body.addEventListener('submit', function (event) {
    var form = event.target;

    window.dataLayer.push({
      'event': 'formSubmit',
      'formId': form.id || null,
      'formName': form.name || null,
      'formAction': form.action || null
    });
  });

  // Capture du changement d'historique (SPA ou changement d'URL sans rechargement)
  window.addEventListener('popstate', function (event) {
    window.dataLayer.push({
      'event': 'gtm.historyChange',
      'oldUrl': document.referrer,
      'newUrl': window.location.href
    });
  });
});
