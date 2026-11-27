export type Ghostwriter = {
  id: string;
  nome: string;
  efeito: string;
  quando_usar: string;
  como_constroi: string;
  instrucoes: string;
};

// A voz da marca sempre vence: o ghostwriter decide a forma de construir a ideia,
// o DNA decide as palavras, o ritmo e o que nunca dizer.
export const GHOSTWRITERS: Ghostwriter[] = [
  {
    id: "automatico",
    nome: "Automático",
    efeito: "A voz acompanha o assunto.",
    quando_usar: "Quando você sabe o que quer dizer, mas ainda não escolheu o jeito.",
    como_constroi: "Lê a intenção, escolhe a abordagem mais forte e mantém essa voz até a legenda.",
    instrucoes:
      "Escolha, entre Natural, Didático, Storyteller, Especialista e Viral, a abordagem que melhor serve ao tema, ao objetivo e ao público. Diga na estratégia qual escolheu e por quê. Mantenha a escolha do primeiro ao último slide e na legenda.",
  },
  {
    id: "natural",
    nome: "Natural",
    efeito: "Uma conversa que dá vontade de continuar.",
    quando_usar: "Bastidores, opinião, rotina, conexão com quem já segue.",
    como_constroi: "Fala com uma pessoa, não com uma plateia. Frases curtas, observações concretas.",
    instrucoes:
      "Escreva como quem fala com uma única pessoa que já conhece a marca. Comece por uma observação concreta do dia a dia, não por uma promessa. Frases curtas, nada de tom de palestra. Cada slide continua a conversa do anterior.",
  },
  {
    id: "didatico",
    nome: "Didático",
    efeito: "Entender primeiro. Aplicar depois.",
    quando_usar: "Ensinar um método, um passo a passo, um conceito que confunde.",
    como_constroi: "Problema claro, explicação em partes, um exemplo, e o que fazer agora.",
    instrucoes:
      "Abra com o erro ou a confusão que o leitor tem hoje. Divida a explicação em partes numeradas ou sequenciais, uma ideia por slide. Inclua pelo menos um exemplo concreto do universo do cliente ideal. Feche com um passo aplicável hoje.",
  },
  {
    id: "storyteller",
    nome: "Storyteller",
    efeito: "Um acontecimento leva à ideia.",
    quando_usar: "Casos de cliente, viradas, histórias da marca, antes e depois.",
    como_constroi: "Cena, tensão, virada, lição. A ideia aparece como consequência da história.",
    instrucoes:
      "Comece no meio de uma cena específica (lugar, momento, fala). Construa tensão nos slides seguintes, revele a virada e só então entregue a lição. Não anuncie a moral na capa: a capa promete a história.",
  },
  {
    id: "especialista",
    nome: "Especialista",
    efeito: "Precisão que sustenta a confiança.",
    quando_usar: "Autoridade, temas técnicos, desfazer mitos, posts para quem decide comprar.",
    como_constroi: "Afirmação firme, argumento, evidência ou critério, consequência prática.",
    instrucoes:
      "Escreva com segurança e precisão, sem jargão vazio. Cada slide faz uma afirmação e a sustenta com critério, dado, exemplo ou mecanismo. Corrija um equívoco comum do mercado. Nada de promessas exageradas.",
  },
  {
    id: "viral",
    nome: "Viral",
    efeito: "Uma ideia fácil de lembrar e compartilhar.",
    quando_usar: "Alcance, salvamentos e compartilhamentos; listas, contrastes, frases-síntese.",
    como_constroi: "Gancho de contraste ou curiosidade, ritmo rápido, frase-síntese que vale um print.",
    instrucoes:
      "Capa com contraste, curiosidade ou afirmação contraintuitiva específica (nunca clichê como 'você precisa saber disso'). Ritmo rápido, slides com pouco texto. Pelo menos um slide com uma frase-síntese que alguém mandaria para um amigo. Sem emojis em excesso, sem caixa alta gritada.",
  },
];

export function getGhostwriter(id: string): Ghostwriter {
  return GHOSTWRITERS.find((g) => g.id === id) ?? GHOSTWRITERS[0];
}
