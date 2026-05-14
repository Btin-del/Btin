# Btin - Central de Atendimento NF-e

Ferramenta completa para suporte t&eacute;cnico em emiss&atilde;o de Notas Fiscais Eletr&ocirc;nicas (NF-e), valida&ccedil;&atilde;o de XMLs, gera&ccedil;&atilde;o de chamados CRM e gerenciamento de imagens.

## Funcionalidades

### Consulta NF-e
- Decodifica&ccedil;&atilde;o completa da chave de acesso (44 d&iacute;gitos)
- Identifica&ccedil;&atilde;o autom&aacute;tica de UF, CNPJ, modelo, s&eacute;rie, n&uacute;mero, tipo de emiss&atilde;o
- Valida&ccedil;&atilde;o do d&iacute;gito verificador
- Link direto para consulta no Portal SEFAZ
- Salvar e copiar informa&ccedil;&otilde;es

### Validar XML
- Upload de arquivo XML ou cole direto
- Valida&ccedil;&atilde;o de estrutura NF-e (vers&atilde;o 4.00)
- Verifica&ccedil;&atilde;o de campos obrigat&oacute;rios (IDE, emitente, destinat&aacute;rio, produtos, totais, transporte)
- Detec&ccedil;&atilde;o de rejei&ccedil;&otilde;es SEFAZ e falhas de schema
- Verifica&ccedil;&atilde;o de consist&ecirc;ncia de valores

### Gerador de Chamado CRM
- Formul&aacute;rio completo: empresa, CNPJ, tema, procedimentos, dados adicionais
- Dados adicionais: sistema atualizado, nuvem/local, vers&atilde;o, m&oacute;dulo
- Gera&ccedil;&atilde;o de c&oacute;digo HTML formatado para CRM
- Pr&eacute;-visualiza&ccedil;&atilde;o do chamado
- Copiar c&oacute;digo HTML

### Gerenciador de Imagens
- Colar prints com Ctrl+V
- Arrastar e soltar imagens
- Zoom com controles (+/- e reset)
- Excluir imagens individuais
- Exportar em HTML ou PDF

### Criador de Links Clic&aacute;veis
- Gerar links em HTML para CRM
- Personalizar cor, tamanho, negrito
- Pr&eacute;-visualiza&ccedil;&atilde;o em tempo real
- Abrir em nova aba

### Hist&oacute;rico
- Salvar consultas, chamados e links
- Consultar e excluir registros
- Persist&ecirc;ncia via localStorage

## Tecnologias
- HTML5, CSS3, JavaScript (Vanilla)
- Google Fonts (Kalam, Caveat, Playfair Display)
- Font Awesome 6
- LocalStorage para persist&ecirc;ncia

## Como Usar
Abra o arquivo `index.html` no navegador ou acesse a vers&atilde;o online deployada.
