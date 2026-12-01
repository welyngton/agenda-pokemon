# Agenda Pokémon

Agenda em pixel art para registrar os Pokémon que você capturou, com visual inspirado nos portáteis coloridos dos anos 90.

**Acesse:** https://welyngton.github.io/agenda-pokemon/

## Recursos

- Pokédex com os 809 Pokémon (busca por nome ou número, filtros por tipo, geração e status).
- Cadastro de capturas: apelido, nível, data, local, Pokébola, sexo, brilhante (shiny) e anotações.
- Vários registros por espécie, edição e "soltar" (excluir).
- Contador de progresso da Pokédex.
- Três paletas: **COR**, **VERDE** (4 tons do portátil original) e **CINZA** (portátil de bolso). Os sprites também são convertidos para os 4 tons.
- Efeitos sonoros 8-bit (Web Audio), com botão para desligar.
- Backup: exportar e importar a agenda em JSON.
- 100% no navegador, sem backend. Os registros ficam no `localStorage`.

## Desenvolvimento

```bash
npm install
npm run dev      # servidor local
npm run build    # gera dist/
```

O deploy no GitHub Pages é feito pelo GitHub Actions a cada push na `main` (`.github/workflows/deploy.yml`).

## Créditos

Dados e sprites de [fanzeyi/pokemon.json](https://github.com/fanzeyi/pokemon.json) (compilação de dados da Bulbapedia).
Pokémon e seus nomes são marcas de The Pokémon Company / Nintendo / Game Freak. Projeto de fã, sem fins lucrativos.
