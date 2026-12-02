// Exemplo pronto: materiais, preços e "receitas" de um estúdio de unhas e depilação
// (tirado das tabelas base do app da Flow/Yume). Gerado automaticamente.
import { Material, Servico } from './types';

export const MATERIAIS_EXEMPLO: Material[] = [
  {
    "id": "ex-acetona",
    "nome": "Acetona",
    "unidade": "ml",
    "embalagem": 500,
    "precoEmbalagem": 22.99,
    "estoque": 500,
    "minimo": 100
  },
  {
    "id": "ex-algodao",
    "nome": "Algodão",
    "unidade": "g",
    "embalagem": 500,
    "precoEmbalagem": 5.99,
    "estoque": 500,
    "minimo": 100
  },
  {
    "id": "ex-esmalte",
    "nome": "Esmalte (cor)",
    "unidade": "atend.",
    "embalagem": 8,
    "precoEmbalagem": 11,
    "estoque": 8,
    "minimo": 2
  },
  {
    "id": "ex-base",
    "nome": "Base",
    "unidade": "ml",
    "embalagem": 8,
    "precoEmbalagem": 7.99,
    "estoque": 8,
    "minimo": 2
  },
  {
    "id": "ex-topcoat",
    "nome": "Top coat",
    "unidade": "ml",
    "embalagem": 10,
    "precoEmbalagem": 11,
    "estoque": 10,
    "minimo": 2
  },
  {
    "id": "ex-oleo",
    "nome": "Óleo secante",
    "unidade": "ml",
    "embalagem": 8,
    "precoEmbalagem": 7.99,
    "estoque": 8,
    "minimo": 2
  },
  {
    "id": "ex-lixa",
    "nome": "Lixa descartável",
    "unidade": "un",
    "embalagem": 100,
    "precoEmbalagem": 8.99,
    "estoque": 100,
    "minimo": 20
  },
  {
    "id": "ex-lixaref",
    "nome": "Lixa refil pé",
    "unidade": "un",
    "embalagem": 50,
    "precoEmbalagem": 35.5,
    "estoque": 50,
    "minimo": 10
  },
  {
    "id": "ex-amolecedor",
    "nome": "Creme amolecedor",
    "unidade": "g",
    "embalagem": 120,
    "precoEmbalagem": 12.99,
    "estoque": 120,
    "minimo": 20
  },
  {
    "id": "ex-hidratante",
    "nome": "Creme hidratante",
    "unidade": "g",
    "embalagem": 120,
    "precoEmbalagem": 19.99,
    "estoque": 120,
    "minimo": 20
  },
  {
    "id": "ex-esfoliante",
    "nome": "Creme esfoliante",
    "unidade": "g",
    "embalagem": 250,
    "precoEmbalagem": 33.99,
    "estoque": 250,
    "minimo": 40
  },
  {
    "id": "ex-hemo",
    "nome": "Pó hemostático",
    "unidade": "g",
    "embalagem": 20,
    "precoEmbalagem": 18.99,
    "estoque": 20,
    "minimo": 4
  },
  {
    "id": "ex-botinha",
    "nome": "Botinha descartável",
    "unidade": "un",
    "embalagem": 100,
    "precoEmbalagem": 5.99,
    "estoque": 100,
    "minimo": 20
  },
  {
    "id": "ex-algspa",
    "nome": "Algodão SPA",
    "unidade": "atend.",
    "embalagem": 10,
    "precoEmbalagem": 10,
    "estoque": 10,
    "minimo": 2
  },
  {
    "id": "ex-liqspa",
    "nome": "Líquido/ácido SPA",
    "unidade": "aplic.",
    "embalagem": 10,
    "precoEmbalagem": 100,
    "estoque": 10,
    "minimo": 2
  },
  {
    "id": "ex-luva",
    "nome": "Luva",
    "unidade": "un",
    "embalagem": 100,
    "precoEmbalagem": 39.99,
    "estoque": 100,
    "minimo": 20
  },
  {
    "id": "ex-mascara",
    "nome": "Máscara",
    "unidade": "un",
    "embalagem": 25,
    "precoEmbalagem": 19.99,
    "estoque": 25,
    "minimo": 5
  },
  {
    "id": "ex-toalha",
    "nome": "Toalha descartável",
    "unidade": "un",
    "embalagem": 50,
    "precoEmbalagem": 39.99,
    "estoque": 50,
    "minimo": 10
  },
  {
    "id": "ex-embal",
    "nome": "Embalagem de autoclave",
    "unidade": "un",
    "embalagem": 100,
    "precoEmbalagem": 39.9,
    "estoque": 100,
    "minimo": 20
  },
  {
    "id": "ex-aguadest",
    "nome": "Água destilada",
    "unidade": "ml",
    "embalagem": 5000,
    "precoEmbalagem": 18,
    "estoque": 5000,
    "minimo": 1000
  },
  {
    "id": "ex-desid",
    "nome": "Desidratador",
    "unidade": "ml",
    "embalagem": 9,
    "precoEmbalagem": 19.95,
    "estoque": 9,
    "minimo": 2
  },
  {
    "id": "ex-primer",
    "nome": "Primer sem ácido",
    "unidade": "ml",
    "embalagem": 10,
    "precoEmbalagem": 19.95,
    "estoque": 10,
    "minimo": 2
  },
  {
    "id": "ex-gelcor",
    "nome": "Esmalte em gel (cores)",
    "unidade": "ml",
    "embalagem": 10,
    "precoEmbalagem": 10.72,
    "estoque": 10,
    "minimo": 2
  },
  {
    "id": "ex-topgel",
    "nome": "Top coat blindado",
    "unidade": "ml",
    "embalagem": 15,
    "precoEmbalagem": 28.47,
    "estoque": 15,
    "minimo": 3
  },
  {
    "id": "ex-gelclassic",
    "nome": "Gel classic (clear/nude)",
    "unidade": "g",
    "embalagem": 14,
    "precoEmbalagem": 36.19,
    "estoque": 14,
    "minimo": 4
  },
  {
    "id": "ex-gel2em1",
    "nome": "Gel 2 em 1 blindagem",
    "unidade": "g",
    "embalagem": 9,
    "precoEmbalagem": 37.9,
    "estoque": 9,
    "minimo": 2
  },
  {
    "id": "ex-amacrep",
    "nome": "Amaciante de cutícula",
    "unidade": "ml",
    "embalagem": 150,
    "precoEmbalagem": 17.9,
    "estoque": 150,
    "minimo": 30
  },
  {
    "id": "ex-oleocut",
    "nome": "Óleo de cutículas",
    "unidade": "ml",
    "embalagem": 10,
    "precoEmbalagem": 13.99,
    "estoque": 10,
    "minimo": 2
  },
  {
    "id": "ex-clorex",
    "nome": "Clorexidina 0,2%",
    "unidade": "ml",
    "embalagem": 3000,
    "precoEmbalagem": 33.99,
    "estoque": 3000,
    "minimo": 500
  },
  {
    "id": "ex-bumer",
    "nome": "Lixa bumerangue",
    "unidade": "un",
    "embalagem": 20,
    "precoEmbalagem": 25.98,
    "estoque": 20,
    "minimo": 5
  },
  {
    "id": "ex-scott",
    "nome": "Pano multiuso",
    "unidade": "un",
    "embalagem": 174,
    "precoEmbalagem": 26.9,
    "estoque": 174,
    "minimo": 30
  },
  {
    "id": "ex-filtro",
    "nome": "Filtro do coletor de pó (kit 100)",
    "unidade": "un",
    "embalagem": 100,
    "precoEmbalagem": 29.9,
    "estoque": 100,
    "minimo": 20
  },
  {
    "id": "ex-rollon",
    "nome": "Cera roll-on (mel)",
    "unidade": "g",
    "embalagem": 100,
    "precoEmbalagem": 19.99,
    "estoque": 100,
    "minimo": 200
  },
  {
    "id": "ex-folha",
    "nome": "Folha de depilação",
    "unidade": "un",
    "embalagem": 100,
    "precoEmbalagem": 21.06,
    "estoque": 100,
    "minimo": 25
  },
  {
    "id": "ex-ceraquente",
    "nome": "Cera quente (mel) 900 g",
    "unidade": "g",
    "embalagem": 900,
    "precoEmbalagem": 56.9,
    "estoque": 900,
    "minimo": 150
  },
  {
    "id": "ex-lencol",
    "nome": "Lençol descartável de maca",
    "unidade": "un",
    "embalagem": 50,
    "precoEmbalagem": 74.94,
    "estoque": 50,
    "minimo": 10
  }
];

type ServicoExemplo = Omit<Servico, 'profissionalIds'>;
export const SERVICOS_EXEMPLO: ServicoExemplo[] = [
  {
    "id": "ex-manicure",
    "nome": "Manicure",
    "preco": 40,
    "duracaoMin": 90,
    "materiais": [
      {
        "materialId": "ex-acetona",
        "qtd": 11
      },
      {
        "materialId": "ex-algodao",
        "qtd": 10
      },
      {
        "materialId": "ex-esmalte",
        "qtd": 1
      },
      {
        "materialId": "ex-base",
        "qtd": 1
      },
      {
        "materialId": "ex-topcoat",
        "qtd": 0.91
      },
      {
        "materialId": "ex-oleo",
        "qtd": 0.4
      },
      {
        "materialId": "ex-lixa",
        "qtd": 1
      },
      {
        "materialId": "ex-amolecedor",
        "qtd": 1
      },
      {
        "materialId": "ex-hidratante",
        "qtd": 1
      },
      {
        "materialId": "ex-hemo",
        "qtd": 0.1
      },
      {
        "materialId": "ex-luva",
        "qtd": 2
      },
      {
        "materialId": "ex-mascara",
        "qtd": 1
      },
      {
        "materialId": "ex-toalha",
        "qtd": 1
      },
      {
        "materialId": "ex-embal",
        "qtd": 1
      },
      {
        "materialId": "ex-aguadest",
        "qtd": 33
      },
      {
        "materialId": "ex-filtro",
        "qtd": 1
      }
    ]
  },
  {
    "id": "ex-pedicure",
    "nome": "Pedicure",
    "preco": 40,
    "duracaoMin": 90,
    "materiais": [
      {
        "materialId": "ex-acetona",
        "qtd": 11
      },
      {
        "materialId": "ex-algodao",
        "qtd": 10
      },
      {
        "materialId": "ex-esmalte",
        "qtd": 1
      },
      {
        "materialId": "ex-lixa",
        "qtd": 1
      },
      {
        "materialId": "ex-lixaref",
        "qtd": 1
      },
      {
        "materialId": "ex-amolecedor",
        "qtd": 1
      },
      {
        "materialId": "ex-hidratante",
        "qtd": 1
      },
      {
        "materialId": "ex-esfoliante",
        "qtd": 1
      },
      {
        "materialId": "ex-base",
        "qtd": 1
      },
      {
        "materialId": "ex-oleo",
        "qtd": 0.4
      },
      {
        "materialId": "ex-topcoat",
        "qtd": 0.91
      },
      {
        "materialId": "ex-hemo",
        "qtd": 0.1
      },
      {
        "materialId": "ex-luva",
        "qtd": 2
      },
      {
        "materialId": "ex-mascara",
        "qtd": 1
      },
      {
        "materialId": "ex-toalha",
        "qtd": 1
      },
      {
        "materialId": "ex-embal",
        "qtd": 1
      },
      {
        "materialId": "ex-aguadest",
        "qtd": 33
      },
      {
        "materialId": "ex-filtro",
        "qtd": 1
      }
    ]
  },
  {
    "id": "ex-maope",
    "nome": "Mão + pé",
    "preco": 80,
    "duracaoMin": 180,
    "materiais": [
      {
        "materialId": "ex-acetona",
        "qtd": 22
      },
      {
        "materialId": "ex-algodao",
        "qtd": 20
      },
      {
        "materialId": "ex-esmalte",
        "qtd": 2
      },
      {
        "materialId": "ex-base",
        "qtd": 2
      },
      {
        "materialId": "ex-topcoat",
        "qtd": 1.82
      },
      {
        "materialId": "ex-oleo",
        "qtd": 0.8
      },
      {
        "materialId": "ex-lixa",
        "qtd": 2
      },
      {
        "materialId": "ex-amolecedor",
        "qtd": 2
      },
      {
        "materialId": "ex-hidratante",
        "qtd": 2
      },
      {
        "materialId": "ex-hemo",
        "qtd": 0.2
      },
      {
        "materialId": "ex-lixaref",
        "qtd": 1
      },
      {
        "materialId": "ex-esfoliante",
        "qtd": 1
      },
      {
        "materialId": "ex-luva",
        "qtd": 2
      },
      {
        "materialId": "ex-mascara",
        "qtd": 1
      },
      {
        "materialId": "ex-toalha",
        "qtd": 1
      },
      {
        "materialId": "ex-embal",
        "qtd": 1
      },
      {
        "materialId": "ex-aguadest",
        "qtd": 33
      },
      {
        "materialId": "ex-filtro",
        "qtd": 1
      }
    ]
  },
  {
    "id": "ex-spa",
    "nome": "SPA dos pés",
    "preco": 80,
    "duracaoMin": 90,
    "materiais": [
      {
        "materialId": "ex-acetona",
        "qtd": 11
      },
      {
        "materialId": "ex-algodao",
        "qtd": 10
      },
      {
        "materialId": "ex-esmalte",
        "qtd": 1
      },
      {
        "materialId": "ex-lixa",
        "qtd": 1
      },
      {
        "materialId": "ex-lixaref",
        "qtd": 1
      },
      {
        "materialId": "ex-amolecedor",
        "qtd": 1
      },
      {
        "materialId": "ex-hidratante",
        "qtd": 1
      },
      {
        "materialId": "ex-esfoliante",
        "qtd": 1
      },
      {
        "materialId": "ex-base",
        "qtd": 1
      },
      {
        "materialId": "ex-oleo",
        "qtd": 0.4
      },
      {
        "materialId": "ex-topcoat",
        "qtd": 0.91
      },
      {
        "materialId": "ex-hemo",
        "qtd": 0.1
      },
      {
        "materialId": "ex-botinha",
        "qtd": 1
      },
      {
        "materialId": "ex-algspa",
        "qtd": 1
      },
      {
        "materialId": "ex-liqspa",
        "qtd": 1
      },
      {
        "materialId": "ex-luva",
        "qtd": 2
      },
      {
        "materialId": "ex-mascara",
        "qtd": 1
      },
      {
        "materialId": "ex-toalha",
        "qtd": 1
      },
      {
        "materialId": "ex-embal",
        "qtd": 1
      },
      {
        "materialId": "ex-aguadest",
        "qtd": 33
      },
      {
        "materialId": "ex-filtro",
        "qtd": 1
      }
    ]
  },
  {
    "id": "ex-gelmao",
    "nome": "Esmaltação em gel (mão)",
    "preco": 85,
    "duracaoMin": 90,
    "materiais": [
      {
        "materialId": "ex-desid",
        "qtd": 0.2
      },
      {
        "materialId": "ex-primer",
        "qtd": 0.2
      },
      {
        "materialId": "ex-gelcor",
        "qtd": 0.5
      },
      {
        "materialId": "ex-topgel",
        "qtd": 0.3
      },
      {
        "materialId": "ex-amacrep",
        "qtd": 3
      },
      {
        "materialId": "ex-oleocut",
        "qtd": 0.1
      },
      {
        "materialId": "ex-clorex",
        "qtd": 10
      },
      {
        "materialId": "ex-bumer",
        "qtd": 1
      },
      {
        "materialId": "ex-scott",
        "qtd": 2
      },
      {
        "materialId": "ex-luva",
        "qtd": 2
      },
      {
        "materialId": "ex-mascara",
        "qtd": 1
      },
      {
        "materialId": "ex-toalha",
        "qtd": 1
      },
      {
        "materialId": "ex-embal",
        "qtd": 1
      },
      {
        "materialId": "ex-aguadest",
        "qtd": 33
      },
      {
        "materialId": "ex-filtro",
        "qtd": 1
      }
    ]
  },
  {
    "id": "ex-gelalong",
    "nome": "Banho de gel",
    "preco": 90,
    "duracaoMin": 90,
    "materiais": [
      {
        "materialId": "ex-desid",
        "qtd": 0.2
      },
      {
        "materialId": "ex-primer",
        "qtd": 0.2
      },
      {
        "materialId": "ex-gelcor",
        "qtd": 0.5
      },
      {
        "materialId": "ex-topgel",
        "qtd": 0.3
      },
      {
        "materialId": "ex-amacrep",
        "qtd": 3
      },
      {
        "materialId": "ex-oleocut",
        "qtd": 0.1
      },
      {
        "materialId": "ex-clorex",
        "qtd": 10
      },
      {
        "materialId": "ex-bumer",
        "qtd": 1
      },
      {
        "materialId": "ex-scott",
        "qtd": 2
      },
      {
        "materialId": "ex-gelclassic",
        "qtd": 2
      },
      {
        "materialId": "ex-gel2em1",
        "qtd": 0.9
      },
      {
        "materialId": "ex-luva",
        "qtd": 2
      },
      {
        "materialId": "ex-mascara",
        "qtd": 1
      },
      {
        "materialId": "ex-toalha",
        "qtd": 1
      },
      {
        "materialId": "ex-embal",
        "qtd": 1
      },
      {
        "materialId": "ex-aguadest",
        "qtd": 33
      },
      {
        "materialId": "ex-filtro",
        "qtd": 1
      }
    ]
  },
  {
    "id": "ex-buco",
    "nome": "Buço",
    "preco": 30,
    "duracaoMin": 30,
    "materiais": [
      {
        "materialId": "ex-ceraquente",
        "qtd": 5
      },
      {
        "materialId": "ex-lencol",
        "qtd": 1
      }
    ]
  },
  {
    "id": "ex-axila",
    "nome": "Axila",
    "preco": 40,
    "duracaoMin": 40,
    "materiais": [
      {
        "materialId": "ex-ceraquente",
        "qtd": 15
      },
      {
        "materialId": "ex-lencol",
        "qtd": 1
      }
    ]
  },
  {
    "id": "ex-virs",
    "nome": "Virilha simples",
    "preco": 50,
    "duracaoMin": 50,
    "materiais": [
      {
        "materialId": "ex-ceraquente",
        "qtd": 25
      },
      {
        "materialId": "ex-lencol",
        "qtd": 1
      }
    ]
  },
  {
    "id": "ex-virc",
    "nome": "Virilha completa",
    "preco": 70,
    "duracaoMin": 60,
    "materiais": [
      {
        "materialId": "ex-ceraquente",
        "qtd": 50
      },
      {
        "materialId": "ex-lencol",
        "qtd": 1
      }
    ]
  },
  {
    "id": "ex-meia",
    "nome": "Meia perna",
    "preco": 65,
    "duracaoMin": 30,
    "materiais": [
      {
        "materialId": "ex-rollon",
        "qtd": 175
      },
      {
        "materialId": "ex-folha",
        "qtd": 12
      },
      {
        "materialId": "ex-lencol",
        "qtd": 1
      }
    ]
  },
  {
    "id": "ex-perna",
    "nome": "Perna inteira",
    "preco": 120,
    "duracaoMin": 60,
    "materiais": [
      {
        "materialId": "ex-rollon",
        "qtd": 350
      },
      {
        "materialId": "ex-folha",
        "qtd": 23
      },
      {
        "materialId": "ex-lencol",
        "qtd": 1
      }
    ]
  },
  {
    "id": "ex-peito",
    "nome": "Peito / barriga",
    "preco": 70,
    "duracaoMin": 30,
    "materiais": [
      {
        "materialId": "ex-rollon",
        "qtd": 40
      },
      {
        "materialId": "ex-folha",
        "qtd": 3
      },
      {
        "materialId": "ex-lencol",
        "qtd": 1
      }
    ]
  },
  {
    "id": "ex-costas",
    "nome": "Costas",
    "preco": 65,
    "duracaoMin": 40,
    "materiais": [
      {
        "materialId": "ex-rollon",
        "qtd": 80
      },
      {
        "materialId": "ex-folha",
        "qtd": 6
      },
      {
        "materialId": "ex-lencol",
        "qtd": 1
      }
    ]
  }
];

/** Junta o exemplo aos dados (não apaga nada e não duplica se carregar duas vezes). */
export function comExemplo<T extends { materiais: Material[]; servicos: Servico[]; profissionais: { id: string }[] }>(b: T): T {
  const ids = b.profissionais.map((p) => p.id);
  return {
    ...b,
    materiais: [...b.materiais, ...MATERIAIS_EXEMPLO.filter((m) => !b.materiais.some((x) => x.id === m.id))],
    servicos: [
      ...b.servicos,
      ...SERVICOS_EXEMPLO.filter((s) => !b.servicos.some((x) => x.id === s.id)).map((s) => ({ ...s, profissionalIds: ids })),
    ],
  };
}
