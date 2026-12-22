# FATCONTROL Client

Dashboard administrativo multi-tenant do FATCONTROL. Porta 4000.

## Como rodar

Requer Node 24.x, a API em `http://localhost:8000` e, para autenticar, o
[`login/`](../login).

```bash
npm install
npm run dev
```

## Variáveis de ambiente

`.env` na raiz do `client/`:

| Variável              | Significado                                        |
| --------------------- | -------------------------------------------------- |
| `NEXT_PUBLIC_API_URL` | URL da API                                         |
| `LOGIN_REDIRECT`      | URL do `login`                                     |
| `DEV_TOKEN`           | Só em desenvolvimento: token fixo que pula o login |

O cookie de sessão dura 24 h (15 min no primeiro acesso). O fluxo OAuth está em
[`login/README.md`](../login/README.md).
