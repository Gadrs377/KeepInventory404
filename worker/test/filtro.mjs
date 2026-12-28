// O que o robô do catálogo guarda e o que deixa de fora: node test/filtro.mjs
// Nomes e categorias reais das lojas (12/2026).
import assert from 'node:assert/strict';
import { worthKeeping, isKit, cleanBrand } from '../src/filtro.js';

const AM = 'www.americanas.com.br';
const keep = (name, category = '', host = 'loja.test', e = 7891000100103) => worthKeeping({ e, name, category, host });

const IN = [
  ['Lava Roupas Líquido Omo Puro Cuidado Galão 5l', '/Limpeza/Roupas/'],
  ['Água Sanitária Super Candida 1L', '/Limpeza/Roupas/'],
  ['Concha de Feijão Inox Tramontina', '/Utilidades e Casa/Utensílios para Cozinha/'],
  ['Pote Hermético 1L Sanremo', '/Utilidades e Casa/Potes/'],
  ['Faca de Pão Tramontina', '/Bazar/Cutelaria/'],
  ['Preservativo Jontex Lubrificado 6 Unidades', '/Farmácia/Preservativos/'],
  ['Lubrificante Íntimo K-Y Gel 50g', '/Higiene/Íntimo/'],
  ['Papel Higiênico Neve Folha Dupla 12 Unidades', '/Limpeza/Papéis/'],
  ['Fralda Pampers Confort Sec XXG 56 Unidades', '/Bebês/Fraldas/'],
  ['Esmalte Risqué Vermelho 8ml', '/Beleza/Unhas/'],
  ['Dipirona Monoidratada 1g 10 Comprimidos', '/Medicamentos/Dor/'],
  ['Ração Whiskas Peixe 500g', '/Pet Shop/Gatos/'],
  ['Kit Shampoo + Condicionador Pantene', '/Higiene/Cabelos/'],
  ['Macarrão Instantâneo Galinha Caipira Nissin 69g Copo', '/Alimentos e bebidas/Massas/', AM],
  ['Chocolate Kit Kat ao Leite 41,5g', '/Alimentos e bebidas/Bomboniere/Chocolate/', AM],
  ['3 Corações Café Tradicional 500g', '/Alimentos e bebidas/Cafés/', AM],
  ['Mel Orgânico 300g', '/Alimentos e bebidas/Mel/', AM],
];
const OUT = [
  ['Vibrador Ponto G Rosa', '/Farmácia/Bem-estar/'],
  ['Pênis Realístico 27 cm Rosa', '/Utilidades/Utensílios/'],
  ['Gel Comum', '/Saúde/Bem estar sexual/'],
  ['Sandália Havaianas Brasil Branco 43/44', '/Vestuário/Calçados/'],
  ['Pneu Routeway 195/60 R15', '/Automotivo/Pneus/'],
  ['Carrinho Galzerano Reversível', '/Carrinho de bebê/'],
  ['Cesta de Natal Luxor - 46 itens', '/Mercearia/'],
  ['Kit 3X: Pasta de Tahine Zero Açúcar', '/Mercearia/'],
  ['Kit 12 Água Tônica St Pierre 200ml', '/Alimentos e bebidas/Bebidas/', AM],
  ['Amendoim Crokíssimo 150g - Embalagem com 24 Unidades', '/Alimentos e bebidas/Snacks/', AM],
  ['3 Cervejas Trooper 473ml + Copo 500ml', '/Alimentos e bebidas/Cerveja/', AM],
  ['Cavalera Gel Cola Fixação Forte 250g', '/Alimentos e bebidas/Bomboniere/Bala de gelatina/', AM],
  ['Copo para Açaí 275ml', '/Alimentos e bebidas/', AM],
  ['Ovos Cozidos Egg Cooker Elétrico', '/Alimentos e bebidas/Hambúrguer/', AM],
];
for (const [n, c, h] of IN) assert.equal(keep(n, c, h), true, `devia entrar: ${n}`);
for (const [n, c, h] of OUT) assert.equal(keep(n, c, h), false, `devia ficar fora: ${n}`);
// Livro (ISBN) e código interno de balança.
assert.equal(keep('Tatu-balão', '/Alimentos e bebidas/', AM, 9786586881844), false);
assert.equal(keep('Queijo Fatiado Kg', '/Frios/', 'loja.test', 2000000012346), false);
assert.equal(keep('Picanha Bovina a Vácuo Zaffari', '/Carnes/', 'www.zaffari.com.br', 2000000012346), true);
assert.equal(isKit('Kit 2X: Macarrão Ninho'), true);
assert.equal(isKit('Kit Kat 41,5g', AM), false);
assert.equal(cleanBrand('Não Disponível'), '');
assert.equal(cleanBrand(' Nestlé '), 'Nestlé');
console.log(`${IN.length + OUT.length + 7} casos do filtro passaram`);
