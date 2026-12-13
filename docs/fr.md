# Anglian Water

Compteur intelligent Anglian Water : consommation d'eau horaire et quotidienne, lue dans le cloud Anglian Water (Royaume-Uni uniquement).

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes.
2. Cherchez **Anglian Water** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

Il faut un compte Anglian Water dont le compte de facturation a un compteur intelligent (smart ou enhanced smart) ; les compteurs basiques relevés à la main ne sont pas pris en charge.

- **Numéro de compte** : indiqué sur votre dernière facture.
- **Jeton de rafraîchissement** : le jeton OAuth de rafraîchissement de votre session Anglian Water My Account. L'intégration ne reproduit pas la connexion interactive (e-mail, mot de passe, code par e-mail) : vous fournissez le jeton, et elle conserve le plus récent reçu dans son volume privé `/data`.
- **Intervalle de rafraîchissement** : fréquence de lecture du cloud (une heure par défaut). Les données du compteur ont environ un jour de retard, jusqu'à quatre.

Le bouton **Tester la connexion** vérifie les identifiants ; lancez ensuite une recherche d'appareils.

## Utilisation

Chaque compteur intelligent devient un appareil avec quatre capteurs : le relevé du compteur (m³), la consommation d'hier (L), la dernière consommation horaire (L) et le coût de l'eau d'hier (£, si votre tarif le fournit).

## Scènes et tableaux de bord

- Déclencheur **Nouveau relevé du compteur** : un relevé plus récent est arrivé (variables : relevé, consommation).
- Déclencheur **Données du compteur en retard** : aucun relevé depuis plus de quatre jours (variable : jours de retard).
- Action de scène **Rafraîchir les données d'eau** : lit le cloud maintenant, au plus une fois par minute (sorties : compteurs, consommation d'hier).
- Widget **Consommation d'eau** : consommation d'hier, relevé, graphique hebdomadaire, fraîcheur des données et bouton de rafraîchissement.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-anglian-water/issues).
