# Conceitos e Decisões Criativas

## Visão Geral

Este documento registra as decisões criativas e técnicas por trás de **O Oceano Entre Versões**.

---

## Identidade Visual

### Paleta de Cores

A paleta foi escolhida para evocar profundidade oceânica e introspecção:

- `#050816` — Fundo quase-negro com matiz azul profundo. Não é preto puro — o leve azul mantém a atmosfera oceânica sem ser agressivo.
- `#0F172A` — Azul-marinho profundo para camadas secundárias.
- `#E2E8F0` — Branco-azulado para texto principal. Mais suave que branco puro.
- `#CFE8FF` — Azul glacial para destaques e elementos em itálico.
- `#7DD3FC` — Brilho atmosférico para partículas com glow e cursor.

### Tipografia

**Cormorant Garamond** para títulos: escolhida pela sua elegância literária, peso leve que transmite fragilidade, e serifas que remetem a páginas antigas de diário. O itálico é especialmente evocativo.

**Inter** para corpo: legibilidade máxima em peso 300 (light), mantendo sofisticação sem competir com os títulos.

---

## Sistema de Partículas

Cada capítulo tem uma configuração única de partículas que reforça sua atmosfera emocional:

### Capítulo 1 — O Menino
- Chuva leve, partículas pequenas
- Movimento vertical suave
- Densidade média-alta: infância é cheia de estímulos

### Capítulo 2 — O Observador
- Sem chuva, flutuação orgânica
- Densidade reduzida: observar é estar à distância
- Opacidade ligeiramente menor

### Capítulo 3 — O Frio
- Menos partículas, menor velocidade
- Opacidade mínima: o vazio emocional se manifesta visualmente
- Ausência é a mensagem

### Capítulo 4 — A Melodia da Alma
- Partículas com glow suave (shadowBlur no canvas)
- Maior densidade: conexão humana traz calor
- Movimento mais presente

### Capítulo 5 — O Naufrágio
- Modo `scatter`: partículas se dispersam em ângulos aleatórios
- Maior count, maior velocidade
- Fragmentação visual como metáfora de ruptura

### Capítulo 6 — O Recomeço
- Glow suave retorna
- Movimento calmo, densidade média
- Equilíbrio entre ausência (cap3) e presença (cap4)

---

## Sistema de Áudio

### Integração Visual

A Web Audio API analisa as frequências da trilha sonora em tempo real. O resultado (valor médio de 0 a 1) multiplica:

- A velocidade de todas as partículas ativas
- A intensidade do glow nas partículas luminosas

O efeito é sutil — a experiência nunca é caótica — mas existe uma respiração visual sincronizada com a música.

### Fade de Volume

Ao iniciar, o áudio começa em volume 0 e sobe gradualmente em 3 segundos usando uma curva de easing. Evita o susto de início abrupto.

---

## Narrativa

Os textos evitam deliberadamente:
- Frases motivacionais
- Clichês de autoajuda
- Linguagem genérica

Em vez disso, usam fragmentos de consciência — curtos, diretos, com espaço para o leitor projetar suas próprias memórias.

A segunda pessoa é evitada. A narração é em primeira pessoa, criando distância íntima: o visitante observa uma vida que poderia ser a sua.

---

## Decisões de UX

### Progressão Bloqueada
O botão "continuar" só aparece após todas as linhas do capítulo estarem visíveis. Isso força um ritmo de leitura contemplativo — não é possível avançar antes de ter visto o conteúdo.

### Sem Scroll
A experiência é totalmente sem rolagem. Cada tela ocupa 100% da viewport. A progressão é narrativa, não espacial.

### Swipe e Teclado
Suporte a swipe horizontal (mobile) e tecla → (desktop) para tornar a navegação fluida sem perder a contemplação.

### Responsividade
Todas as medidas usam `clamp()` para escalar suavemente entre mobile e desktop. A experiência não "quebra" em nenhuma tela — apenas respira diferente.

---

## Filosofia Final

> A melhor experiência digital é aquela que você esquece que é digital.

O objetivo de cada decisão técnica foi desaparecer — que o código não seja percebido, apenas sentido.
