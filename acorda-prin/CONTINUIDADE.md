# Acorda Prin!

Aplicativo independente em https://igormorais-gif.github.io/cifra-pra-mim/acorda-prin/
Abra por HTTPS ou sirva a pasta com python -m http.server em localhost. A senha é fornecida separadamente ao proprietário. Não a registre no Git. A página e o código são públicos. Imagens, partituras e áudio ficam em um pacote cifrado autenticado. Fotos e tomadas brutas ficam fora dele.

## Mapa do projeto

- index.html contém a cena, a entrada e o painel musical.
- app.js abre o pacote e monta as quatro pistas com um relógio AudioContext. O ponto de corte de cada compasso é 49.056 amostras a 24 kHz. O andamento padrão conserva as formas de onda. tempo.js adapta o algoritmo de sobreposição e soma do laboratório original.
- palco.js usa poses pintadas e recortes articulados em coordenadas de 1536 × 1024. A origem do indicador é (616,595), o contato é (735,579). A boca segue primeiro o Rum. O Lé determina a preparação e o retorno, com o contato disparado pelos tempos da pista. Carol dorme durante todo o ciclo. A grade apresenta quatro grupos de três colcheias, com uma sílaba por subdivisão do Rum.
- mao00 até mao08 devem ser concatenadas na ordem numérica. Primeiros 16 bytes de sal, 12 bytes de IV, restante AES-GCM com tag de 16 bytes e chave de 256 bits via PBKDF2 SHA-256 com 600000 iterações. O conteúdo começa com uma linha JSON de nomes e tamanhos, seguida dos arquivos em ordem. Para editar, use a rotina de abertura local com autorização do dono, gere novo sal e IV ao empacotar e nunca versione material em claro.
- Dentro do pacote, 2.webp é a base em desenho animado e 7.webp a pose de contato com a boca aberta. Pistas FLAC 0 e 2 com a voz do Nilo, 1 e 3 com Rumpi e Gan, 4 e 5 com Rum e Lé instrumentais. score.json preserva os dados dos 10 compassos. ev.json guarda os ataques do Rum e do Lé em amostras, índice silábico, frase, intensidade, compasso e posição na grade.

## Decisões e verificação

Matriz do Laboratório de Atabaque Integral, revisão 9614651, sala-0 a sala-3. Rumpi e Gan instrumentais em FLAC. A matriz vocal tem quatro vozes. O Rum segue a forma da revisão 4. Na virada, TU ocupa o lugar de DAR antes do TÔ seguinte. O Lé tem cinco ataques por compasso, nos índices 0, 3, 6, 9 e 11, com microtempo individual. A sequência de sete atravessa o início do compasso seguinte.

Testado em Chromium com telas 390 × 844 e 844 × 390. Conferir ainda no Safari e no Android físicos, sobretudo latência de saída por Bluetooth, contato do indicador e pronúncia no andamento final. A cena usa animação 2D por recortes e poses, com expressões parciais. A partitura é uma grade de símbolos, sem fac-símile. Para evoluir, ampliar as poses faciais e revisar a virada com o autor. Manter a pasta do laboratório original intacta.

## Revisão 2

Rum montado em frases contínuas, sem cortes internos em “falando”. Duas tomadas, com ajuste de duração por frase quando necessário. Lé em 78% de volume por padrão. Os ataques do Lé continuam seguindo a matriz. A grade de canto representa as posições musicais de referência, não uma medição fonética.

## Revisão 3
Na gravação de origem, nos compassos 3, 4, 5 e 9 a chamada é BO RA PRIN A COR TU TÔ FA LAN DO COM TU. O último TU atravessa a barra. O TU de substituição vem de boraprin, 3,118 a 3,301 s. Rum 44% à esquerda e Lé 73% à direita com reverberação estéreo filtrada e pré-atraso de 31 ms. Rumpi e Gan originais. Duas novas poses em aquarela. Carol dorme durante a execução inteira.

## Revisão 4
Rum em A A A B | A A A B (16,352 s), com seletores de estudo só A e só B. As tomadas originais usadas em ordem são 0,1,6,2,7,0,1,8 em base zero. A troca de frase ocorre no BO para preservar o TU anterior. As outras pistas mantêm seus dez compassos (20,44 s). O relógio comum fecha em 40 compassos. Sem repetição, para ao fim da forma selecionada do Rum.

## Revisão 5
A resposta inteira TÔ FA LAN DO COM TU do terceiro A (índice 6 na fonte) é copiada em estéreo para todas as respostas antes da mudança de andamento. A virada mantém o TU que antecede o TÔ. A grade e o painel seguem as articulações da matriz. Pulso marrom, grave azul, médio vermelho.

## Revisão 6
sustainCom prolonga a vogal nasal de COM em 1.016 amostras (42,33 ms) dentro da duração já disponível. Alteração restrita a 617–718 ms da resposta aprovada, antes da mudança de andamento. TU e FA LAN DO permanecem intactos. Os valores de sobreposição são específicos desta tomada de 24 kHz.

## Revisão 7
As pistas de Rumpi e Gan são exclusivamente instrumentais. As pistas 4 e 5 são Rum e Lé instrumentais, com ajustes de camada independentes no painel e Solo/Mute vinculados à voz de cada um. O banco instrumental foi renderizado em 24 kHz com realBuffer em modo integral. Rum instrumental acompanha AAAB AAAB com transição de 14 ms iniciada 68 ms antes do compasso. Lé, Rumpi e Gan seguem os 10 compassos originais. A grade do Rumpi lê as sílabas da matriz. Gan alterna TU e KU como convenção de leitura dos sete ataques, todos originalmente anotados TOM. As quatro linhas usam o mesmo relógio.

## Revisão 8
A mão de cima segue os eventos reais do Rumpi em rows[2]. A pose 8.webp contém a manga vermelha, o antebraço e os cinco dedos. A ponta do indicador chega à manga rosa em (733,310). A mão de baixo continua seguindo o Lé em rows[1]. As duas respeitam os estados de solo e mute. Áudios e eventos preservados da revisão 7.
