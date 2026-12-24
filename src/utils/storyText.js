import gameConfig from '../config/story.json';

// "n" = Narratore (chi regala), "p" = Protagonista (chi riceve) — gli unici due
// personaggi il cui genere è scelto per cliente; tutti gli altri sono fissi.
const ROLE_KEYS = { n: 'Narratore', p: 'Protagonista' };

const NAME_PLACEHOLDER = /\{\{(n|p)\.nome\}\}/g;
const GENDER_PLACEHOLDER = /\{\{(n|p):([^|{}]*)\|([^{}]*)\}\}/g;

export const getCharacterName = (characterKey) =>
  gameConfig.characters?.[characterKey]?.name || characterKey;

// Risolve nel testo i placeholder {{n.nome}}/{{p.nome}} e {{n:forma maschile|forma femminile}}
// (idem con "p") in base al campo "genere" ("M"|"F") configurato su Narratore/Protagonista.
export const resolveText = (text) => {
  if (!text) return text;

  return text
    .replace(NAME_PLACEHOLDER, (_, role) => getCharacterName(ROLE_KEYS[role]))
    .replace(GENDER_PLACEHOLDER, (_, role, maschile, femminile) => {
      const genere = gameConfig.characters?.[ROLE_KEYS[role]]?.genere;
      return genere === 'F' ? femminile : maschile;
    });
};
