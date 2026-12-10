const STOP_WORDS = new Set([
  'action', 'fait', 'maniere', 'etat', 'personne', 'objet', 'chose', 'ensemble', 'partie', 'espece', 'sorte',
  'qualite', 'caractere', 'celui', 'celle', 'ceux', 'quelque', 'quelqu', 'etre', 'avoir', 'faire', 'aller',
  'donner', 'donne', 'mettre', 'rendre', 'rend', 'pouvoir', 'vouloir', 'devoir', 'savoir', 'voir', 'dire',
  'prendre', 'venir', 'sert', 'existe', 'importe', 'convient', 'attache', 'consiste', 'creation',
  'pour', 'dans', 'avec', 'sans', 'comme', 'sous', 'entre', 'vers', 'chez', 'dont', 'mais', 'donc', 'puis',
  'tres', 'plus', 'moins', 'bien', 'aussi', 'tout', 'tous', 'toute', 'toutes', 'autre', 'autres', 'meme',
  'petit', 'petite', 'grand', 'grande', 'jeune', 'vieux', 'bon', 'bonne', 'mauvais', 'mauvaise', 'beau', 'belle',
  'premier', 'premiere', 'second', 'deux', 'trois', 'plusieurs', 'chaque', 'quel', 'quelle', 'lequel',
  'permet', 'permettant', 'servant', 'utilise', 'utiliser', 'designe', 'designant', 'relatif', 'relative',
  'propre', 'particulier', 'particuliere', 'general', 'generale', 'moyen', 'moyenne', 'forme', 'genre', 'type',
  'exemple', 'moment', 'temps', 'lieu', 'endroit', 'milieu', 'niveau', 'sens', 'facon', 'suite',
  'apres', 'avant', 'pendant', 'depuis', 'toujours', 'souvent', 'jamais', 'encore', 'deja', 'assez', 'trop',
  'peut', 'peuvent', 'soit', 'sont', 'etait', 'sera', 'aura', 'leurs', 'leur', 'cette', 'surtout', 'beaucoup',
  'francais', 'arabe', 'correspondant', 'mot', 'terme', 'nom', 'verbe', 'adjectif', 'telle', 'telles',
  'fois', 'nombre', 'certain', 'certaine', 'certains',
]);

// Map professions, roles, actions, and abstract human feelings to human-free objects/places/scenery
export const HUMAN_TO_OBJECT_MAP: Record<string, string> = {
  agriculteur: 'tracteur champ ble campagne',
  agricultrice: 'tracteur champ ble campagne',
  fermier: 'ferme grange tracteur prairie',
  paysan: 'champ ble moisson campagne',
  medecin: 'stethoscope cabinet medical',
  docteur: 'stethoscope trousse medicale',
  infirmier: 'trousse secours hopital',
  infirmiere: 'trousse secours hopital',
  pharmacien: 'pharmacie flacons medicaments',
  dentiste: 'brosse dents fauteuil dentaire',
  boulanger: 'pain baguette four boulangerie',
  boulangere: 'pain croissant boulangerie',
  patissier: 'gateau patisserie tarte',
  cuisinier: 'casserole ustensiles cuisine',
  cuisiniere: 'casserole ustensiles cuisine',
  pompier: 'camion pompier casque rouge',
  pilote: 'avion cockpit ciel nuages',
  professeur: 'tableau noir craie classe vide',
  enseignant: 'tableau noir livres classe vide',
  enseignante: 'tableau noir livres classe vide',
  jardinier: 'arrosoir outils jardin fleurs',
  peintre: 'palette peinture pinceaux toile',
  musicien: 'guitare piano notes musique',
  musicienne: 'violon piano notes musique',
  chanteur: 'microphone studio musique',
  chanteuse: 'microphone notes musique',
  ecrivain: 'stylo plume livre cahier',
  auteur: 'livre ouvert stylo bureau',
  menuisier: 'rabot scie bois atelier',
  charpentier: 'charpente bois outils',
  architecte: 'plan architecture maquette batiment',
  astronaute: 'fusee espace planetes etoiles',
  marin: 'voilier mer vagues boussole',
  matelot: 'navire ancre corde mer',
  pecheur: 'barque filet peche lac',
  photographe: 'appareil photo objectif',
  horloger: 'horloge engrenages montre',
  forgeron: 'enclume marteau fer forge',
  bibliothecaire: 'bibliotheque rayons livres',
  courir: 'chaussures sport piste athletisme',
  course: 'piste athletisme ligne depart',
  coureur: 'chaussures sport piste stade',
  nager: 'piscine eau bleue lignes',
  nageur: 'piscine eau bleue',
  cycliste: 'velo route montagne',
  voyageur: 'valise boussole carte voyage',
  heureux: 'soleil arc en ciel prairie fleurs',
  joie: 'fleurs soleil lumiere prairie',
  bonheur: 'lever soleil montagne fleurs',
  triste: 'gouttes pluie fenetre nuages',
  tristesse: 'pluie nuages gris mer',
  paix: 'colombe branche olivier ciel',
  courage: 'sommet montagne lever soleil',
  chanter: 'microphone partition notes musique',
  lire: 'livre ouvert bibliotheque table',
  etudier: 'livres cahier bureau lampe',
  ecrire: 'stylo plume cahier papier',
  dormir: 'oreiller lit lune etoiles',
  manger: 'assiette table couverts repas',
  boire: 'verre eau carafe table',
  cuisiner: 'marmite legumes cuillere bois',
  conduire: 'route voiture volant',
  travailler: 'bureau ordinateur cahier lampe',
  jouer: 'jouets cubes bois ballon',
  ecouter: 'casque audio musique onde',
  regarder: 'jumelles longue vue paysage',
  camper: 'tente camping foret montagne',
  pecher: 'canne peche lac calme',
  naviguer: 'voilier boussole ocean',
  jardiner: 'arrosoir plantes fleurs terre',
  dessiner: 'crayons couleur carnet dessin',
  peindre: 'pinceaux palette couleurs',
  bricoler: 'boite outils marteau tournevis',
  calculer: 'calculatrice regle cahier math',
  mesurer: 'regle metre ruban compas',
  peser: 'balance poids mesure',
  ranger: 'etagere boites livres ordonnes',
  nettoyer: 'eponge savon eau propre',
  ouvrir: 'cle serrure porte bois',
  fermer: 'cadenas porte bois',
  allumer: 'lampe bougie flamme lumiere',
  eteindre: 'bougie nuit etoiles',
  voyager: 'train valise carte monde',
  voler: 'avion ailes ciel nuages',
  marcher: 'sentier foret chemin nature',
  sauter: 'trampoline nuages ciel',
};

// Strict whitelist / classification of words that can display safe photos (inanimate objects, animals, plants, food, vehicles, nature).
// All verbs, adjectives, adverbs, abstract nouns, human words, and emotions must use the 100% human-free SVG illustration.
const SAFE_PHOTO_CATEGORIES_RE = /^(?:animal|plante|fruit|legume|nourriture|aliment|boisson|objet|vetement|vehicule|batiment|instrument|nature|fleur|arbre|materiau|element|fete)\b/i;

const ALWAYS_SAFE_OBJECT_WORDS = new Set([
  'abeille', 'avion', 'aurore', 'arbre', 'archipel', 'arc-en-ciel', 'assiette', 'ananas', 'abricot',
  'balai', 'balancoire', 'ballon', 'banane', 'barque', 'bassin', 'bateau', 'berceau', 'bijou', 'biscuit',
  'biche', 'bicyclette', 'blé', 'bloc', 'bois', 'boîte', 'bonbon', 'bouchon', 'bougie', 'boussole',
  'bouteille', 'bureau', 'bus', 'cabane', 'cadeau', 'cadran', 'café', 'cahier', 'caillou', 'camion',
  'campagne', 'canal', 'canard', 'candélabre', 'canapé', 'carabine', 'carafe', 'carosse', 'carte',
  'cascade', 'casque', 'casserole', 'cassin', 'cavalier', 'cèdre', 'cerise', 'chaine', 'châle',
  'chambre', 'champignon', 'chapeau', 'chariot', 'charrette', 'chat', 'château', 'chaussette', 'chaussure',
  'chemin', 'cheminée', 'chemise', 'chêne', 'cheval', 'chèvre', 'chien', 'chiffon', 'chocolat', 'cigogne',
  'ciel', 'ciment', 'cire', 'ciseau', 'citadelle', 'citron', 'cloche', 'clocher', 'coffre', 'coing',
  'colline', 'colombe', 'colonne', 'compas', 'coq', 'coquillage', 'corbeille', 'corde', 'corne',
  'costume', 'coton', 'couette', 'couleur', 'couteau', 'couverture', 'crabe', 'cravate', 'crayon',
  'cristal', 'croix', 'cuillère', 'cuisinière', 'culotte', 'cygne', 'dahlia', 'daim', 'dalmatien',
  'damier', 'danse', 'datte', 'dauphin', 'dé', 'delta', 'dentelle', 'désert', 'diamant', 'disque',
  'docteur', 'dolmen', 'domino', 'donjon', 'drakkar', 'dromadaire', 'dune', 'eau', 'ébène', 'écaille',
  'écharpe', 'échelle', 'éclair', 'école', 'écureuil', 'édifice', 'église', 'éléphant', 'élixir',
  'émeraude', 'éolienne', 'épée', 'épi', 'épice', 'éponge', 'écureuil', 'escalier', 'espace', 'espadon',
  'étang', 'étoile', 'étoffe', 'étui', 'eucalyptus', 'façade', 'faisan', 'faucon', 'fauteuil', 'fève',
  'feuille', 'feutre', 'fiacre', 'ficelle', 'figue', 'filet', 'flamme', 'flûte', 'foin', 'fontaine',
  'forêt', 'fraise', 'framboise', 'fromage', 'fruit', 'fusée', 'galaxie', 'galet', 'gant', 'gare',
  'gâteau', 'gazelle', 'géant', 'girafe', 'givre', 'glace', 'gobelet', 'gorge', 'gousse', 'goutte',
  'graine', 'grenade', 'grenouille', 'grille', 'guitare', 'haricot', 'herbe', 'hibou', 'hiéroglyphe',
  'hippopotame', 'hirondelle', 'horizon', 'horloge', 'hutte', 'igloo', 'île', 'imperméable', 'encrier',
  'insecte', 'Iris', 'jaguar', 'jalousie', 'jardin', 'jasmin', 'javelot', 'jean', 'jouet', 'journal',
  'joyau', 'jubé', 'jungle', 'jupe', 'kiwi', 'koala', 'kiosque', 'labo', 'labyrinthe', 'laine', 'lait',
  'lampe', 'lanterne', 'lapin', 'lavande', 'légume', 'lentille', 'léopard', 'lézard', 'libellule',
  'lièvre', 'lilas', 'limonade', 'lion', 'livre', 'locomotive', 'logis', 'lorgnon', 'lotus', 'loupe',
  'lune', 'lustre', 'lutin', 'lyre', 'macaron', 'machine', 'madrier', 'magasin', 'maïs', 'maison',
  'malette', 'malle', 'mammouth', 'mandarine', 'manège', 'manteau', 'manuscrit', 'marbre', 'marée',
  'marguerite', 'marin', 'marmite', 'marron', 'marteau', 'masque', 'matelas', 'médaille', 'melon',
  'menthe', 'mer', 'merise', 'métal', 'météore', 'miel', 'mille-feuille', 'mimosa', 'mine', 'miroir',
  'mitaine', 'mobile', 'modèle', 'moine', 'molosse', 'monnaie', 'montagne', 'monument', 'moquette',
  'morceau', 'mosaïque', 'moteur', 'moto', 'motte', 'mouchoir', 'moule', 'moulin', 'mousse', 'mousse',
  'moustique', 'mouton', 'mur', 'musée', 'myrtille', 'nacre', 'nageoire', 'narcisse', 'nature',
  'navire', 'nectar', 'neige', 'nénuphar', 'nid', 'noisette', 'noix', 'nombril', 'nouille', 'nuage',
  'oasis', 'océan', 'œillet', 'œuf', 'oignon', 'oiseau', 'olivier', 'ombrelle', 'omelette', 'oncle',
  'opale', 'orange', 'orchestre', 'orchidée', 'orFEVRE', 'orgue', 'ornement', 'ortie', 'oud', 'ours',
  'outil', 'ovale', 'page', 'pagode', 'paillasse', 'pain', 'palais', 'palmier', 'panier', 'panneau',
  'pantoufle', 'papaye', 'papillon', 'parachute', 'parapluie', 'parchemin', 'parfum', 'paroi', 'parterre',
  'pastèque', 'patate', 'pâtisserie', 'pavillon', 'pêche', 'peigne', 'pelouse', 'pendule', 'perle',
  'perroquet', 'perruque', 'pétale', 'phare', 'piano', 'pic', 'pièce', 'pied', 'piège', 'pierre',
  'pigeon', 'pile', 'pilier', 'pilule', 'pin', 'pince', 'pinceau', 'piste', 'placard', 'plafond',
  'plage', 'planche', 'planète', 'plante', 'plaquette', 'plat', 'platane', 'plateau', 'plâtre', 'pluie',
  'plume', 'poche', 'poêle', 'poème', 'poing', 'poire', 'poirier', 'poisson', 'poivre', 'pollen',
  'polochon', 'pomme', 'pompier', 'pont', 'porcelaine', 'porche', 'port', 'portail', 'porte',
  'portefeuille', 'portier', 'portrait', 'poste', 'pot', 'potager', 'poteau', 'poubelle', 'pouce',
  'poudre', 'poule', 'poulet', 'poumon', 'poupée', 'pousse', 'poussière', 'poutre', 'prairie', 'prune',
  'prunier', 'puits', 'pull', 'pyjama', 'pyramide', 'quai', 'quartz', 'quiche', 'quille', 'quinoa',
  'rabot', 'radeau', 'radis', 'raisin', 'rameau', 'rampe', 'rançon', 'rapace', 'rasoir', 'râteau',
  'rayon', 'récif', 'reflet', 'régime', 'reine', 'relais', 'rembarde', 'remède', 'rempart', 'renard',
  'résille', 'résine', 'rhinocéros', 'rideau', 'rivière', 'robe', 'robinet', 'roche', 'rocher',
  'roi', 'romarin', 'ronde', 'ronzier', 'roseraie', 'rosée', 'rosier', 'rotin', 'roue', 'rouge-gorge',
  'rouleau', 'route', 'ruban', 'ruche', 'ruelle', 'ruine', 'ruisseau', 'sable', 'sachet', 'safran',
  'salamandre', 'salle', 'salon', 'sandalette', 'saphir', 'sardine', 'satin', 'saule', 'saumon',
  'savon', 'scarabée', 'scie', 'sculpture', 'seau', 'sel', 'selle', 'semaine', 'semelle', 'sentier',
  'sérac', 'serein', 'serpent', 'serre', 'serrure', 'serviette', 'sifflet', 'sillon', 'siphon',
]);

export function normalizeWordKey(word: string): string {
  return word
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function hasObjectRemap(word: string): boolean {
  return Boolean(HUMAN_TO_OBJECT_MAP[normalizeWordKey(word)]);
}

export function isInherentlyHumanWord(word: string, definition?: string): boolean {
  const normW = normalizeWordKey(word);
  // If not explicitly in our safe concrete object/animal/plant list AND not in human-to-object map,
  // return true (meaning treat as human/abstract/verb/adjective -> strict SVG fallback, 0% photo risk!)
  if (ALWAYS_SAFE_OBJECT_WORDS.has(normW) || HUMAN_TO_OBJECT_MAP[normW]) {
    return false;
  }
  return true;
}

export function buildSmartImageQuery(word: string, definition?: string): string {
  const cleanWord = word.trim();
  const normTarget = normalizeWordKey(cleanWord);

  if (HUMAN_TO_OBJECT_MAP[normTarget]) {
    return HUMAN_TO_OBJECT_MAP[normTarget];
  }
  return cleanWord;
}

const NO_HUMANS_MODIFIER =
  '-homme -femme -personne -humain -enfant -portrait -visage -man -woman -people -person -human -face';

export function buildContextPhotoUrl(word: string, definition?: string): string | null {
  if (isInherentlyHumanWord(word, definition)) {
    return null;
  }
  const query = `${buildSmartImageQuery(word, definition)} ${NO_HUMANS_MODIFIER}`;
  return `https://tse1.mm.bing.net/th?q=${encodeURIComponent(query)}&w=640&h=480&c=7&rs=1&p=0`;
}

let cachedWikiMap: Record<string, string> | null = null;
let wikiMapPromise: Promise<Record<string, string>> | null = null;

export function getCachedWikiWordImages(): Record<string, string> | null {
  return cachedWikiMap;
}

export function loadWikiWordImages(): Promise<Record<string, string>> {
  if (cachedWikiMap) {
    return Promise.resolve(cachedWikiMap);
  }
  if (!wikiMapPromise) {
    wikiMapPromise = fetch('/wiki-word-images.json')
      .then((res) => (res.ok ? res.json() : {}))
      .then((data: unknown) => {
        const parsed =
          data && typeof data === 'object' ? (data as Record<string, string>) : {};
        cachedWikiMap = parsed;
        return parsed;
      })
      .catch(() => {
        cachedWikiMap = {};
        return {};
      });
  }
  return wikiMapPromise;
}
