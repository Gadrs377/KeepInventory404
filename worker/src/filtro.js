// O que o robô do catálogo (catalog.js) guarda e o que deixa de fora.
// Entra o que se usa e se repõe em casa (comida, bebida, limpeza, higiene,
// beleza, bebê, remédio, ração) e utensílio vendido em mercado (concha, pote,
// faca). Fica de fora roupa, brinquedo, eletrônico, móvel, livro, peça de
// carro, produto adulto e kit montado por vendedor. O nome vale mais que a
// categoria e, na dúvida, entra: produto a mais não atrapalha, produto que
// falta faz o app não achar.
// Só o robô filtra: o que a pessoa escaneia na mão nunca passa por aqui.

const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// Nunca entra, em loja nenhuma (camisinha e lubrificante são de farmácia: ficam).
const ADULT = /\b(dildos?|consolos? (realistico|de borracha|de silicone|vibra\w*)|vibrador(es)?|penis|protese (peniana|realistica)|masturbador(es)?|plug anal|anel peniano|sex ?shop|sado(masoquis\w*)?|bem estar sexual|erotic[oa]s?|sexy shop|calcinha comestivel)\b/;

// Pelo nome, é coisa de casa: entra mesmo numa categoria ruim.
const KEEP = /\b(conchas?|potes?|facas?|garfos?|colher(es)?|talher(es)?|espatulas?|escumadeiras?|peneiras?|raladores?|abridor(es)?|descascador(es)?|tabuas?|pegador(es)?|copos?|pratos?|xicaras?|canecas?|tigelas?|panelas?|frigideiras?|formas?|assadeiras?|jarras?|garrafas?|marmitas?|filtros? de (papel|cafe)|papel|guardanapos?|sacos?|sacolas?|prendedor(es)?|velas?|fosforos?|isqueiros?|pilhas?|baterias?|lampadas?|esponjas?|panos?|rodos?|vassouras?|baldes?|luvas?|inseticidas?|repelentes?|racao|petiscos?|areia|fraldas?|lencos?|shampoo|sabonetes?|cremes?|detergentes?|desinfetantes?|sabao|amaciantes?|biscoitos?|chocolates?|bombo(m|ns)|balas?|cafes?|chas?|sucos?|leites?|fertilizantes?|adubos?|snacks?|ossos?|barbear|absorventes?|toalhas? de papel)\b/;

// Categoria que não é de consumo.
const OFF_CATEGORY = /\b(vestuario|moda|roupas?|calcados?|meias?|brinquedos?|carrinhos? de bebe|cadeirinhas?|bebe conforto|eletro(nicos?|domesticos?|portateis)?|informatica|celular(es)?|telefonia|smartphones?|tv|games?|automotiv[oa]s?|ferramentas?|brocas?( odontologicas?)?|livros?|moveis|decoracao|cama,? mesa e banho|esportes?( e lazer)?|piscinas?|instrumentos musicais|malas?|relogios?|joias?|bijuterias?)\b/;

// Categoria de consumo: vale mais que a de cima ("Limpeza/Roupas" é lava-roupas).
const HOME_CATEGORY = /\b(limpeza|lavanderia|mercearia|bebidas?|alimentos?|higiene|perfumaria|medicamentos?|remedios|racao|petiscos?)\b/;

// Combo de loja ou de vendedor: o código não é o da embalagem.
const KIT = /\b(kit|combo)s? ?(c\/|com )?\d+ ?(x|un|unid\w*|und|pcs|pecas|potes?|garrafas?|latas?|caixas?|pacotes?)?\b|\bcestas? (basica|de natal|de presente|de pascoa|natalina|de cafe|gourmet)|^cesta\b|\bcombos?\b/;

// Site com muitos vendedores (Americanas): lá "kit" e "N unidades" são quase
// sempre montados por quem vende, e a seção de comida tem coisa que não é comida.
const MARKET_KIT = /\b(kit(?! ?kat)|combo|cesta|atacado|granel)\b|\b(embalagem|caixa|pacote|fardo|display|cx|pct) (com|c\/) ?\d+|\bc\/ ?\d+|\b\d+ ?(caixas|pacotes|potes|garrafas|latas|sacos|frascos|pecas|pcs)\b|^\d{1,3} (?!(em|cereais|graos|queijos|coracoes|corticas)\b)[a-z]+s\b|\b\d+ ?x\b|\+ ?(copo|taca|toalha|caneca|brinde)/;
const NOT_FOOD = /\b(eletric[oa]s?|cozedor|cooker|manta|armazenamento|organizador(a|es)?|para vender|pesca|gel cola|fixacao|capilar|cabelos?|livro|cobertor|almofada|camiseta|adesivos?|enfeites?|fantasia|pelucia|caes|cachorros?|gatos?|suporte|refratometro|tapioqueira|modeladora|iluminadora|halloween|maquina|luminaria|quadro|capinha|brinquedo)\b|^(tacas?|copos?|canecas?|garrafas?|cestas?|potes?) /;

const HOUSE_STORE = 'www.zaffari.com.br';
export const MARKETPLACES = new Set(['www.americanas.com.br']);

export const isKit = (name, host = '') => {
  const n = norm(name);
  return KIT.test(n) || (MARKETPLACES.has(host) && MARKET_KIT.test(n));
};

// true: o robô guarda. `e` é o código como número (gtinNumber).
export function worthKeeping({ e, name, category = '', host = '' }) {
  const n = norm(name);
  const c = norm(category);
  if (n.replace(/[^a-z]/g, '').length < 4) return false;
  if (ADULT.test(n) || ADULT.test(c)) return false;
  // Livro (ISBN) e código interno de balança (13 dígitos começando com 2: cada
  // loja usa o mesmo número para um produto diferente; vale o de onde a casa compra).
  if (e >= 978e10 && e < 980e10) return false;
  if (e >= 2e12 && e < 3e12 && host !== HOUSE_STORE) return false;
  if (isKit(name, host)) return false;
  if (MARKETPLACES.has(host)) return !NOT_FOOD.test(n);
  return !OFF_CATEGORY.test(c) || HOME_CATEGORY.test(c) || KEEP.test(n);
}

// Marca que a loja preenche só por preencher ("Não Disponível") vale como sem marca.
export const cleanBrand = (b) => { const t = String(b || '').trim(); return /^(nao disponivel|nao informad[oa]|sem marca|generic[oa]?|outros|n\/a|-+)$/.test(norm(t)) ? '' : t; };
