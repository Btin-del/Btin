/* ========================================
   BTIN - Central de Atendimento NF-e
   Application Logic
   ======================================== */

// ==================== NAVIGATION ====================

document.addEventListener('DOMContentLoaded', () => {
    initNavigation();
    initImagePaste();
    initXMLDragDrop();
    loadStats();
    loadHistory();
});

function initNavigation() {
    const navItems = document.querySelectorAll('.nav-item');
    const dashCards = document.querySelectorAll('.dash-card[data-goto]');
    const sidebarToggle = document.getElementById('sidebar-toggle');
    const sidebar = document.getElementById('sidebar');

    navItems.forEach(item => {
        item.addEventListener('click', () => {
            const section = item.dataset.section;
            navigateTo(section);
        });
    });

    dashCards.forEach(card => {
        card.addEventListener('click', () => {
            navigateTo(card.dataset.goto);
        });
    });

    sidebarToggle.addEventListener('click', () => {
        sidebar.classList.toggle('open');
    });

    // Close sidebar on mobile when clicking content
    document.getElementById('main-content').addEventListener('click', () => {
        if (window.innerWidth <= 768) {
            sidebar.classList.remove('open');
        }
    });
}

function navigateTo(sectionId) {
    // Update nav
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.toggle('active', item.dataset.section === sectionId);
    });
    // Update sections
    document.querySelectorAll('.content-section').forEach(section => {
        section.classList.toggle('active', section.id === sectionId);
    });
    // Close sidebar on mobile
    if (window.innerWidth <= 768) {
        document.getElementById('sidebar').classList.remove('open');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ==================== TOAST NOTIFICATIONS ====================

function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const icons = {
        success: 'fa-check-circle',
        error: 'fa-exclamation-circle',
        warning: 'fa-exclamation-triangle',
        info: 'fa-info-circle'
    };

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
        <i class="fas ${icons[type]}"></i>
        <span class="toast-message">${message}</span>
        <button class="toast-close" onclick="this.parentElement.remove()"><i class="fas fa-times"></i></button>
    `;
    container.appendChild(toast);

    setTimeout(() => {
        toast.style.animation = 'toastSlideOut 0.3s ease-out forwards';
        setTimeout(() => toast.remove(), 300);
    }, 4000);
}

// ==================== CONSULTA NF-e ====================

const UF_CODES = {
    '11': 'Rond\u00f4nia', '12': 'Acre', '13': 'Amazonas', '14': 'Roraima',
    '15': 'Par\u00e1', '16': 'Amap\u00e1', '17': 'Tocantins', '21': 'Maranh\u00e3o',
    '22': 'Piau\u00ed', '23': 'Cear\u00e1', '24': 'Rio Grande do Norte',
    '25': 'Para\u00edba', '26': 'Pernambuco', '27': 'Alagoas', '28': 'Sergipe',
    '29': 'Bahia', '31': 'Minas Gerais', '32': 'Esp\u00edrito Santo',
    '33': 'Rio de Janeiro', '35': 'S\u00e3o Paulo', '41': 'Paran\u00e1',
    '42': 'Santa Catarina', '43': 'Rio Grande do Sul',
    '50': 'Mato Grosso do Sul', '51': 'Mato Grosso',
    '52': 'Goi\u00e1s', '53': 'Distrito Federal'
};

const SEFAZ_URLS = {
    '11': 'https://www.sefin.ro.gov.br/', '12': 'https://www.sefaz.ac.gov.br/',
    '13': 'https://www.sefaz.am.gov.br/', '14': 'https://www.sefaz.rr.gov.br/',
    '15': 'https://www.sefa.pa.gov.br/', '16': 'https://www.sefaz.ap.gov.br/',
    '17': 'https://www.sefaz.to.gov.br/', '21': 'https://www.sefaz.ma.gov.br/',
    '22': 'https://www.sefaz.pi.gov.br/', '23': 'https://www.sefaz.ce.gov.br/',
    '24': 'https://www.set.rn.gov.br/', '25': 'https://www.sefaz.pb.gov.br/',
    '26': 'https://www.sefaz.pe.gov.br/', '27': 'https://www.sefaz.al.gov.br/',
    '28': 'https://www.sefaz.se.gov.br/', '29': 'https://www.sefaz.ba.gov.br/',
    '31': 'https://www.fazenda.mg.gov.br/', '32': 'https://www.sefaz.es.gov.br/',
    '33': 'https://www.fazenda.rj.gov.br/', '35': 'https://www.fazenda.sp.gov.br/',
    '41': 'https://www.fazenda.pr.gov.br/', '42': 'https://www.sef.sc.gov.br/',
    '43': 'https://www.sefaz.rs.gov.br/', '50': 'https://www.sefaz.ms.gov.br/',
    '51': 'https://www.sefaz.mt.gov.br/', '52': 'https://www.economia.go.gov.br/',
    '53': 'https://www.fazenda.df.gov.br/'
};

const TIPO_EMISSAO = {
    '1': 'Normal', '2': 'Conting\u00eancia FS-IA', '3': 'Conting\u00eancia SCAN',
    '4': 'Conting\u00eancia EPEC', '5': 'Conting\u00eancia FS-DA',
    '6': 'Conting\u00eancia SVC-AN', '7': 'Conting\u00eancia SVC-RS',
    '9': 'Conting\u00eancia Off-Line NFC-e'
};

const MODELO_DOC = {
    '55': 'NF-e (Modelo 55)',
    '65': 'NFC-e (Modelo 65)'
};

function consultarNFe() {
    const chave = document.getElementById('chave-acesso').value.replace(/\D/g, '');
    const resultArea = document.getElementById('nfe-result');
    const chaveInfo = document.getElementById('chave-info');

    if (chave.length !== 44) {
        showToast('A chave de acesso deve conter exatamente 44 d\u00edgitos num\u00e9ricos.', 'error');
        return;
    }

    // Validate check digit
    if (!validarDigitoVerificador(chave)) {
        showToast('D\u00edgito verificador inv\u00e1lido! Verifique a chave de acesso.', 'warning');
    }

    // Decode the key
    const ufCod = chave.substring(0, 2);
    const aaaamm = chave.substring(2, 6);
    const cnpj = chave.substring(6, 20);
    const modelo = chave.substring(20, 22);
    const serie = chave.substring(22, 25);
    const numero = chave.substring(25, 34);
    const tipoEmissao = chave.substring(34, 35);
    const codNumerico = chave.substring(35, 43);
    const dv = chave.substring(43, 44);

    const ano = '20' + aaaamm.substring(0, 2);
    const mes = aaaamm.substring(2, 4);

    document.getElementById('dec-uf').textContent = UF_CODES[ufCod] || `C\u00f3d. ${ufCod}`;
    document.getElementById('dec-data').textContent = `${mes}/${ano}`;
    document.getElementById('dec-cnpj').textContent = formatCNPJ(cnpj);
    document.getElementById('dec-modelo').textContent = MODELO_DOC[modelo] || `Modelo ${modelo}`;
    document.getElementById('dec-serie').textContent = parseInt(serie, 10);
    document.getElementById('dec-numero').textContent = parseInt(numero, 10).toLocaleString('pt-BR');
    document.getElementById('dec-tipo').textContent = TIPO_EMISSAO[tipoEmissao] || `Tipo ${tipoEmissao}`;
    document.getElementById('dec-cod').textContent = codNumerico;
    document.getElementById('dec-dv').textContent = dv;

    chaveInfo.classList.remove('hidden');

    // Build the consultation URL
    const consultaUrl = `https://www.nfe.fazenda.gov.br/portal/consultaRecaptcha.aspx?tipoConsulta=completa&tipoConteudo=XbSeqxE8pl8=&nfe=${chave}`;

    resultArea.classList.remove('hidden');
    resultArea.className = 'result-area result-info';
    resultArea.innerHTML = `
        <h4 style="margin-bottom: 1rem; color: var(--info);"><i class="fas fa-info-circle"></i> Consulta NF-e</h4>
        <p style="margin-bottom: 0.75rem;">Chave de acesso decodificada com sucesso!</p>
        <div class="xml-field">
            <span class="xml-field-name">Estado:</span>
            <span class="xml-field-value">${UF_CODES[ufCod] || 'N\u00e3o identificado'}</span>
        </div>
        <div class="xml-field">
            <span class="xml-field-name">CNPJ Emitente:</span>
            <span class="xml-field-value">${formatCNPJ(cnpj)}</span>
        </div>
        <div class="xml-field">
            <span class="xml-field-name">Modelo:</span>
            <span class="xml-field-value">${MODELO_DOC[modelo] || modelo}</span>
        </div>
        <div class="xml-field">
            <span class="xml-field-name">N\u00famero NF:</span>
            <span class="xml-field-value">${parseInt(numero, 10).toLocaleString('pt-BR')}</span>
        </div>
        <div class="xml-field">
            <span class="xml-field-name">S\u00e9rie:</span>
            <span class="xml-field-value">${parseInt(serie, 10)}</span>
        </div>
        <div class="xml-field">
            <span class="xml-field-name">Tipo Emiss\u00e3o:</span>
            <span class="xml-field-value">${TIPO_EMISSAO[tipoEmissao] || tipoEmissao}</span>
        </div>
        <p style="margin-top: 1rem;">
            <a href="${consultaUrl}" target="_blank" style="color: var(--primary-light); text-decoration: underline;">
                <i class="fas fa-external-link-alt"></i> Clique aqui para consultar no portal da SEFAZ
            </a>
        </p>
    `;

    // Update stats
    incrementStat('consultas');
    showToast('Chave de acesso decodificada com sucesso!', 'success');
}

function validarDigitoVerificador(chave) {
    const chave43 = chave.substring(0, 43);
    const dvInformado = parseInt(chave.substring(43), 10);
    let peso = 2;
    let soma = 0;

    for (let i = chave43.length - 1; i >= 0; i--) {
        soma += parseInt(chave43[i], 10) * peso;
        peso = peso >= 9 ? 2 : peso + 1;
    }

    const resto = soma % 11;
    const dvCalculado = resto < 2 ? 0 : 11 - resto;
    return dvCalculado === dvInformado;
}

function formatCNPJ(cnpj) {
    return cnpj.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5');
}

function abrirSefaz() {
    const chave = document.getElementById('chave-acesso').value.replace(/\D/g, '');
    if (chave.length >= 2) {
        const ufCod = chave.substring(0, 2);
        const url = SEFAZ_URLS[ufCod] || 'https://www.nfe.fazenda.gov.br/portal/principal.aspx';
        window.open(url, '_blank');
    } else {
        window.open('https://www.nfe.fazenda.gov.br/portal/principal.aspx', '_blank');
    }
}

function copiarInfoNFe() {
    const chaveInfo = document.getElementById('chave-info');
    if (chaveInfo.classList.contains('hidden')) {
        showToast('Realize uma consulta primeiro.', 'warning');
        return;
    }

    const chave = document.getElementById('chave-acesso').value;
    const info = `
Chave de Acesso: ${chave}
UF: ${document.getElementById('dec-uf').textContent}
Data Emiss\u00e3o: ${document.getElementById('dec-data').textContent}
CNPJ: ${document.getElementById('dec-cnpj').textContent}
Modelo: ${document.getElementById('dec-modelo').textContent}
S\u00e9rie: ${document.getElementById('dec-serie').textContent}
N\u00famero NF: ${document.getElementById('dec-numero').textContent}
Tipo Emiss\u00e3o: ${document.getElementById('dec-tipo').textContent}
    `.trim();

    navigator.clipboard.writeText(info).then(() => {
        showToast('Informa\u00e7\u00f5es copiadas para a \u00e1rea de transfer\u00eancia!', 'success');
    });
}

function salvarConsulta() {
    const chave = document.getElementById('chave-acesso').value;
    if (!chave || document.getElementById('chave-info').classList.contains('hidden')) {
        showToast('Realize uma consulta antes de salvar.', 'warning');
        return;
    }

    const consultas = JSON.parse(localStorage.getItem('btin_consultas') || '[]');
    consultas.unshift({
        id: Date.now(),
        chave: chave,
        uf: document.getElementById('dec-uf').textContent,
        cnpj: document.getElementById('dec-cnpj').textContent,
        numero: document.getElementById('dec-numero').textContent,
        modelo: document.getElementById('dec-modelo').textContent,
        data: new Date().toLocaleString('pt-BR')
    });

    localStorage.setItem('btin_consultas', JSON.stringify(consultas));
    incrementStat('salvos');
    loadHistory();
    showToast('Consulta salva com sucesso!', 'success');
}

// ==================== VALIDAR XML ====================

function initXMLDragDrop() {
    const dropZone = document.getElementById('xml-drop-zone');
    const fileInput = document.getElementById('xml-file-input');

    if (!dropZone || !fileInput) return;

    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.classList.add('drag-over');
    });

    dropZone.addEventListener('dragleave', () => {
        dropZone.classList.remove('drag-over');
    });

    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.classList.remove('drag-over');
        const file = e.dataTransfer.files[0];
        if (file) loadXMLFile(file);
    });

    dropZone.addEventListener('click', () => fileInput.click());

    fileInput.addEventListener('change', (e) => {
        if (e.target.files[0]) loadXMLFile(e.target.files[0]);
    });
}

function loadXMLFile(file) {
    if (!file.name.endsWith('.xml')) {
        showToast('Por favor, selecione um arquivo XML.', 'error');
        return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
        document.getElementById('xml-content').value = e.target.result;
        showToast(`Arquivo "${file.name}" carregado com sucesso!`, 'success');
    };
    reader.readAsText(file);
}

function validarXML() {
    const xmlContent = document.getElementById('xml-content').value.trim();
    const resultArea = document.getElementById('xml-result');

    if (!xmlContent) {
        showToast('Cole ou carregue um conte\u00fado XML para validar.', 'warning');
        return;
    }

    resultArea.classList.remove('hidden');
    const errors = [];
    const warnings = [];
    const info = [];
    let parsedXml;

    // Parse XML
    try {
        const parser = new DOMParser();
        parsedXml = parser.parseFromString(xmlContent, 'text/xml');

        const parseError = parsedXml.querySelector('parsererror');
        if (parseError) {
            errors.push('Erro de parsing XML: O XML n\u00e3o est\u00e1 bem formado. ' + parseError.textContent.substring(0, 200));
        }
    } catch (e) {
        errors.push('Erro cr\u00edtico ao processar o XML: ' + e.message);
        renderXMLResult(resultArea, errors, warnings, info, null);
        return;
    }

    if (errors.length === 0) {
        // Validate NF-e structure
        validateNFeStructure(parsedXml, errors, warnings, info);
    }

    renderXMLResult(resultArea, errors, warnings, info, parsedXml);
    incrementStat('xmls');
}

function validateNFeStructure(doc, errors, warnings, info) {
    const ns = 'http://www.portalfiscal.inf.br/nfe';

    // Check for root element
    const nfeProc = doc.querySelector('nfeProc') || doc.getElementsByTagNameNS(ns, 'nfeProc')[0];
    const nfe = doc.querySelector('NFe') || doc.getElementsByTagNameNS(ns, 'NFe')[0];
    const infNFe = doc.querySelector('infNFe') || doc.getElementsByTagNameNS(ns, 'infNFe')[0];

    if (!nfeProc && !nfe && !infNFe) {
        // Check if it's a rejection event
        const retEnviNFe = doc.querySelector('retEnviNFe') || doc.getElementsByTagNameNS(ns, 'retEnviNFe')[0];
        const retConsReciNFe = doc.querySelector('retConsReciNFe') || doc.getElementsByTagNameNS(ns, 'retConsReciNFe')[0];

        if (retEnviNFe || retConsReciNFe) {
            const cStat = (retEnviNFe || retConsReciNFe).querySelector('cStat');
            const xMotivo = (retEnviNFe || retConsReciNFe).querySelector('xMotivo');
            if (cStat) {
                const statCode = cStat.textContent;
                if (statCode !== '104' && statCode !== '100') {
                    errors.push(`Rejei\u00e7\u00e3o SEFAZ - C\u00f3digo: ${statCode} - ${xMotivo ? xMotivo.textContent : 'Sem descri\u00e7\u00e3o'}`);
                } else {
                    info.push(`Status SEFAZ: ${statCode} - ${xMotivo ? xMotivo.textContent : ''}`);
                }
            }

            // Check individual protocol
            const infProt = (retEnviNFe || retConsReciNFe).querySelector('infProt');
            if (infProt) {
                extractProtocolInfo(infProt, errors, warnings, info);
            }

            return;
        }

        warnings.push('N\u00e3o foi poss\u00edvel identificar a estrutura como NF-e. Verifique se o XML \u00e9 de uma nota fiscal.');
        return;
    }

    // Extract NF-e info
    if (infNFe) {
        const chNFe = infNFe.getAttribute('Id');
        if (chNFe) {
            info.push(`Chave de Acesso: ${chNFe.replace('NFe', '')}`);
        }

        const versao = infNFe.getAttribute('versao');
        if (versao) {
            info.push(`Vers\u00e3o do Layout: ${versao}`);
            if (parseFloat(versao) < 4.0) {
                warnings.push(`Vers\u00e3o do layout (${versao}) est\u00e1 desatualizada. A vers\u00e3o atual \u00e9 4.00.`);
            }
        }

        // Validate IDE
        validateIDE(infNFe, errors, warnings, info);
        // Validate Emitente
        validateEmitente(infNFe, errors, warnings, info);
        // Validate Destinat\u00e1rio
        validateDestinatario(infNFe, errors, warnings, info);
        // Validate Products
        validateProdutos(infNFe, errors, warnings, info);
        // Validate Totals
        validateTotais(infNFe, errors, warnings, info);
        // Validate Transport
        validateTransporte(infNFe, errors, warnings, info);
    }

    // Check protocol
    const protNFe = doc.querySelector('protNFe');
    if (protNFe) {
        const infProt = protNFe.querySelector('infProt');
        if (infProt) {
            extractProtocolInfo(infProt, errors, warnings, info);
        }
    } else if (nfeProc) {
        warnings.push('XML de NF-e processada n\u00e3o cont\u00e9m protocolo de autoriza\u00e7\u00e3o (protNFe).');
    }

    // Check signature
    const signature = doc.querySelector('Signature');
    if (signature) {
        info.push('Assinatura digital presente no XML.');
    } else {
        warnings.push('Assinatura digital n\u00e3o encontrada no XML.');
    }
}

function extractProtocolInfo(infProt, errors, warnings, info) {
    const cStat = infProt.querySelector('cStat');
    const xMotivo = infProt.querySelector('xMotivo');
    const nProt = infProt.querySelector('nProt');
    const dhRecbto = infProt.querySelector('dhRecbto');

    if (cStat) {
        const code = cStat.textContent;
        const motivo = xMotivo ? xMotivo.textContent : '';

        if (code === '100') {
            info.push(`Autorizada: ${code} - ${motivo}`);
            if (nProt) info.push(`Protocolo: ${nProt.textContent}`);
            if (dhRecbto) info.push(`Data Autoriza\u00e7\u00e3o: ${dhRecbto.textContent}`);
        } else if (code === '101' || code === '135') {
            info.push(`Cancelada: ${code} - ${motivo}`);
        } else {
            errors.push(`Rejei\u00e7\u00e3o: ${code} - ${motivo}`);
        }
    }
}

function validateIDE(infNFe, errors, warnings, info) {
    const ide = infNFe.querySelector('ide');
    if (!ide) {
        errors.push('Elemento <ide> (identifica\u00e7\u00e3o da NF-e) n\u00e3o encontrado.');
        return;
    }

    const requiredFields = ['cUF', 'natOp', 'mod', 'serie', 'nNF', 'dhEmi', 'tpNF', 'idDest', 'cMunFG', 'tpImp', 'tpEmis', 'tpAmb', 'finNFe', 'indFinal', 'indPres', 'procEmi'];
    requiredFields.forEach(field => {
        const el = ide.querySelector(field);
        if (!el || !el.textContent.trim()) {
            errors.push(`Campo obrigat\u00f3rio <ide/${field}> ausente ou vazio.`);
        }
    });

    const tpAmb = ide.querySelector('tpAmb');
    if (tpAmb && tpAmb.textContent === '2') {
        warnings.push('NF-e emitida em ambiente de HOMOLOGA\u00c7\u00c3O (tpAmb=2). N\u00e3o tem validade fiscal.');
    }

    const nNF = ide.querySelector('nNF');
    if (nNF) info.push(`N\u00famero NF: ${parseInt(nNF.textContent, 10).toLocaleString('pt-BR')}`);

    const serie = ide.querySelector('serie');
    if (serie) info.push(`S\u00e9rie: ${serie.textContent}`);

    const dhEmi = ide.querySelector('dhEmi');
    if (dhEmi) info.push(`Data Emiss\u00e3o: ${dhEmi.textContent}`);
}

function validateEmitente(infNFe, errors, warnings, info) {
    const emit = infNFe.querySelector('emit');
    if (!emit) {
        errors.push('Elemento <emit> (emitente) n\u00e3o encontrado.');
        return;
    }

    const cnpj = emit.querySelector('CNPJ');
    const cpf = emit.querySelector('CPF');
    if (!cnpj && !cpf) {
        errors.push('CNPJ ou CPF do emitente n\u00e3o encontrado.');
    } else {
        const doc = cnpj ? cnpj.textContent : cpf.textContent;
        info.push(`Emitente ${cnpj ? 'CNPJ' : 'CPF'}: ${cnpj ? formatCNPJ(doc) : doc}`);
    }

    const xNome = emit.querySelector('xNome');
    if (!xNome || !xNome.textContent.trim()) {
        errors.push('Raz\u00e3o social do emitente (xNome) n\u00e3o encontrada.');
    } else {
        info.push(`Emitente: ${xNome.textContent}`);
    }

    const enderEmit = emit.querySelector('enderEmit');
    if (!enderEmit) {
        errors.push('Endere\u00e7o do emitente (enderEmit) n\u00e3o encontrado.');
    } else {
        const requiredAddr = ['xLgr', 'nro', 'xBairro', 'cMun', 'xMun', 'UF'];
        requiredAddr.forEach(f => {
            if (!enderEmit.querySelector(f)) {
                warnings.push(`Campo de endere\u00e7o do emitente <enderEmit/${f}> ausente.`);
            }
        });
    }

    const ie = emit.querySelector('IE');
    if (!ie || !ie.textContent.trim()) {
        warnings.push('Inscri\u00e7\u00e3o Estadual do emitente n\u00e3o encontrada.');
    }

    const crt = emit.querySelector('CRT');
    if (crt) {
        const crtMap = { '1': 'Simples Nacional', '2': 'Simples Nacional - Excesso', '3': 'Regime Normal' };
        info.push(`Regime Tribut\u00e1rio: ${crtMap[crt.textContent] || crt.textContent}`);
    }
}

function validateDestinatario(infNFe, errors, warnings, info) {
    const dest = infNFe.querySelector('dest');
    if (!dest) {
        warnings.push('Elemento <dest> (destinat\u00e1rio) n\u00e3o encontrado.');
        return;
    }

    const cnpj = dest.querySelector('CNPJ');
    const cpf = dest.querySelector('CPF');
    const idEstrangeiro = dest.querySelector('idEstrangeiro');
    if (!cnpj && !cpf && !idEstrangeiro) {
        warnings.push('CNPJ, CPF ou ID estrangeiro do destinat\u00e1rio n\u00e3o encontrado.');
    }
}

function validateProdutos(infNFe, errors, warnings, info) {
    const dets = infNFe.querySelectorAll('det');
    if (dets.length === 0) {
        errors.push('Nenhum item/produto encontrado na NF-e.');
        return;
    }

    info.push(`Total de itens: ${dets.length}`);

    dets.forEach((det, index) => {
        const nItem = det.getAttribute('nItem') || (index + 1);
        const prod = det.querySelector('prod');
        if (!prod) {
            errors.push(`Item ${nItem}: Elemento <prod> n\u00e3o encontrado.`);
            return;
        }

        const requiredProd = ['cProd', 'xProd', 'NCM', 'CFOP', 'uCom', 'qCom', 'vUnCom', 'vProd'];
        requiredProd.forEach(f => {
            const el = prod.querySelector(f);
            if (!el || !el.textContent.trim()) {
                errors.push(`Item ${nItem}: Campo obrigat\u00f3rio <${f}> ausente ou vazio.`);
            }
        });

        // Validate NCM (8 digits)
        const ncm = prod.querySelector('NCM');
        if (ncm && ncm.textContent.length !== 8) {
            warnings.push(`Item ${nItem}: NCM "${ncm.textContent}" n\u00e3o possui 8 d\u00edgitos.`);
        }

        // Validate CFOP
        const cfop = prod.querySelector('CFOP');
        if (cfop && cfop.textContent.length !== 4) {
            warnings.push(`Item ${nItem}: CFOP "${cfop.textContent}" inv\u00e1lido.`);
        }

        // Check tax element
        const imposto = det.querySelector('imposto');
        if (!imposto) {
            errors.push(`Item ${nItem}: Elemento <imposto> n\u00e3o encontrado.`);
        }
    });
}

function validateTotais(infNFe, errors, warnings, info) {
    const total = infNFe.querySelector('total');
    if (!total) {
        errors.push('Elemento <total> n\u00e3o encontrado.');
        return;
    }

    const icmsTot = total.querySelector('ICMSTot');
    if (!icmsTot) {
        errors.push('Elemento <ICMSTot> n\u00e3o encontrado.');
        return;
    }

    const vNF = icmsTot.querySelector('vNF');
    if (vNF) {
        info.push(`Valor Total NF: R$ ${parseFloat(vNF.textContent).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`);
    }

    // Validate sum of products vs total
    const vProd = icmsTot.querySelector('vProd');
    if (vProd) {
        const dets = infNFe.querySelectorAll('det');
        let somaProd = 0;
        dets.forEach(det => {
            const prodVProd = det.querySelector('prod > vProd');
            if (prodVProd) somaProd += parseFloat(prodVProd.textContent);
        });

        const diff = Math.abs(somaProd - parseFloat(vProd.textContent));
        if (diff > 0.02) {
            warnings.push(`Diferen\u00e7a entre soma dos produtos (R$ ${somaProd.toFixed(2)}) e vProd total (R$ ${vProd.textContent}).`);
        }
    }
}

function validateTransporte(infNFe, errors, warnings, info) {
    const transp = infNFe.querySelector('transp');
    if (!transp) {
        warnings.push('Elemento <transp> (transporte) n\u00e3o encontrado.');
        return;
    }

    const modFrete = transp.querySelector('modFrete');
    if (!modFrete) {
        warnings.push('Modalidade de frete (modFrete) n\u00e3o informada.');
    }
}

function renderXMLResult(resultArea, errors, warnings, info, doc) {
    let html = '';

    if (errors.length > 0) {
        resultArea.className = 'result-area result-error';
        html += `<h4 style="color: var(--danger); margin-bottom: 1rem;"><i class="fas fa-times-circle"></i> Erros Encontrados (${errors.length})</h4>`;
        errors.forEach(err => {
            html += `<div class="xml-error-item"><i class="fas fa-exclamation-circle" style="color: var(--danger); margin-right: 0.5rem;"></i>${err}</div>`;
        });
    } else {
        resultArea.className = 'result-area result-success';
        html += `<h4 style="color: var(--success); margin-bottom: 1rem;"><i class="fas fa-check-circle"></i> XML V\u00e1lido</h4>`;
    }

    if (warnings.length > 0) {
        html += `<h4 class="xml-section-title" style="color: var(--warning);"><i class="fas fa-exclamation-triangle"></i> Avisos (${warnings.length})</h4>`;
        warnings.forEach(w => {
            html += `<div class="xml-warning-item"><i class="fas fa-exclamation-triangle" style="color: var(--warning); margin-right: 0.5rem;"></i>${w}</div>`;
        });
    }

    if (info.length > 0) {
        html += `<h4 class="xml-section-title"><i class="fas fa-info-circle"></i> Informa\u00e7\u00f5es Extra\u00eddas</h4>`;
        info.forEach(i => {
            html += `<div class="xml-success-item"><i class="fas fa-check" style="color: var(--success); margin-right: 0.5rem;"></i>${i}</div>`;
        });
    }

    resultArea.innerHTML = html;
    showToast(errors.length > 0 ? `${errors.length} erro(s) encontrado(s) no XML.` : 'XML validado com sucesso!', errors.length > 0 ? 'error' : 'success');
}

function limparXML() {
    document.getElementById('xml-content').value = '';
    document.getElementById('xml-result').classList.add('hidden');
    document.getElementById('xml-file-input').value = '';
    showToast('Campos limpos.', 'info');
}

// ==================== CHAMADO CRM ====================

function gerarChamadoCRM() {
    const empresa = document.getElementById('crm-empresa').value.trim();
    const cnpj = document.getElementById('crm-cnpj-empresa').value.trim();
    const tema = document.getElementById('crm-tema').value.trim();
    const procedimentos = document.getElementById('crm-procedimentos').value.trim();
    const atualizado = document.getElementById('crm-atualizado').checked;
    const nuvem = document.getElementById('crm-nuvem').checked;
    const local = document.getElementById('crm-local').checked;
    const versao = document.getElementById('crm-versao').value.trim();
    const modulo = document.getElementById('crm-modulo').value.trim();
    const observacoes = document.getElementById('crm-observacoes').value.trim();

    if (!empresa || !tema) {
        showToast('Preencha pelo menos a Empresa e o Tema do chamado.', 'warning');
        return;
    }

    const dataAtual = new Date().toLocaleString('pt-BR');
    const procedimentosFormatados = procedimentos
        .split('\n')
        .filter(l => l.trim())
        .map((line, i) => `<li style="margin-bottom:6px;font-family:'Segoe UI',Tahoma,sans-serif;font-size:13px;color:#2d3748;">${line.trim()}</li>`)
        .join('\n');

    const htmlCode = `<div style="font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;max-width:700px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;box-shadow:0 4px 12px rgba(0,0,0,0.08);">
  <div style="background:linear-gradient(135deg,#4f46e5,#7c3aed);padding:20px 24px;color:white;">
    <h2 style="margin:0;font-size:18px;font-weight:600;letter-spacing:0.5px;"><span style="margin-right:8px;">&#128221;</span> Relat\u00f3rio de Atendimento</h2>
    <p style="margin:6px 0 0;font-size:12px;opacity:0.85;">${dataAtual}</p>
  </div>
  <div style="padding:24px;">
    <table style="width:100%;border-collapse:collapse;margin-bottom:20px;">
      <tr>
        <td style="padding:10px 14px;background:#f7fafc;border:1px solid #e2e8f0;font-weight:600;color:#4a5568;font-size:13px;width:160px;font-family:'Segoe UI',sans-serif;">
          <span style="margin-right:6px;">&#127970;</span> Empresa
        </td>
        <td style="padding:10px 14px;border:1px solid #e2e8f0;color:#2d3748;font-size:13px;font-family:'Segoe UI',sans-serif;">${empresa}</td>
      </tr>
      ${cnpj ? `<tr>
        <td style="padding:10px 14px;background:#f7fafc;border:1px solid #e2e8f0;font-weight:600;color:#4a5568;font-size:13px;font-family:'Segoe UI',sans-serif;">
          <span style="margin-right:6px;">&#128196;</span> CNPJ
        </td>
        <td style="padding:10px 14px;border:1px solid #e2e8f0;color:#2d3748;font-size:13px;font-family:'Segoe UI',sans-serif;">${cnpj}</td>
      </tr>` : ''}
      <tr>
        <td style="padding:10px 14px;background:#f7fafc;border:1px solid #e2e8f0;font-weight:600;color:#4a5568;font-size:13px;font-family:'Segoe UI',sans-serif;">
          <span style="margin-right:6px;">&#127991;</span> Tema
        </td>
        <td style="padding:10px 14px;border:1px solid #e2e8f0;color:#2d3748;font-size:13px;font-family:'Segoe UI',sans-serif;"><strong>${tema}</strong></td>
      </tr>
      ${versao ? `<tr>
        <td style="padding:10px 14px;background:#f7fafc;border:1px solid #e2e8f0;font-weight:600;color:#4a5568;font-size:13px;font-family:'Segoe UI',sans-serif;">
          <span style="margin-right:6px;">&#128640;</span> Vers\u00e3o
        </td>
        <td style="padding:10px 14px;border:1px solid #e2e8f0;color:#2d3748;font-size:13px;font-family:'Segoe UI',sans-serif;">${versao}</td>
      </tr>` : ''}
      ${modulo ? `<tr>
        <td style="padding:10px 14px;background:#f7fafc;border:1px solid #e2e8f0;font-weight:600;color:#4a5568;font-size:13px;font-family:'Segoe UI',sans-serif;">
          <span style="margin-right:6px;">&#128230;</span> M\u00f3dulo
        </td>
        <td style="padding:10px 14px;border:1px solid #e2e8f0;color:#2d3748;font-size:13px;font-family:'Segoe UI',sans-serif;">${modulo}</td>
      </tr>` : ''}
    </table>

    <div style="margin-bottom:20px;">
      <h3 style="font-size:14px;color:#4f46e5;margin:0 0 10px;font-family:'Segoe UI',sans-serif;border-bottom:2px solid #e2e8f0;padding-bottom:6px;">
        <span style="margin-right:6px;">&#9881;</span> Dados Adicionais
      </h3>
      <div style="display:flex;gap:12px;flex-wrap:wrap;">
        <span style="display:inline-block;padding:6px 14px;border-radius:20px;font-size:12px;font-family:'Segoe UI',sans-serif;font-weight:500;background:${atualizado ? '#c6f6d5;color:#22543d' : '#fed7d7;color:#9b2c2c'};">
          ${atualizado ? '&#10003; Sistema Atualizado' : '&#10007; Sistema Desatualizado'}
        </span>
        <span style="display:inline-block;padding:6px 14px;border-radius:20px;font-size:12px;font-family:'Segoe UI',sans-serif;font-weight:500;background:${nuvem ? '#bee3f8;color:#2a4365' : '#e2e8f0;color:#4a5568'};">
          ${nuvem ? '&#9729; Sistema em Nuvem' : '&#128187; Sistema Local'}
        </span>
        ${local ? `<span style="display:inline-block;padding:6px 14px;border-radius:20px;font-size:12px;font-family:'Segoe UI',sans-serif;font-weight:500;background:#fefcbf;color:#744210;">
          &#128421; Instalado em M\u00e1quina Local
        </span>` : ''}
      </div>
    </div>

    ${procedimentos ? `<div style="margin-bottom:20px;">
      <h3 style="font-size:14px;color:#4f46e5;margin:0 0 10px;font-family:'Segoe UI',sans-serif;border-bottom:2px solid #e2e8f0;padding-bottom:6px;">
        <span style="margin-right:6px;">&#128203;</span> Procedimentos Realizados
      </h3>
      <ol style="margin:0;padding-left:20px;">
        ${procedimentosFormatados}
      </ol>
    </div>` : ''}

    ${observacoes ? `<div style="margin-bottom:10px;">
      <h3 style="font-size:14px;color:#4f46e5;margin:0 0 10px;font-family:'Segoe UI',sans-serif;border-bottom:2px solid #e2e8f0;padding-bottom:6px;">
        <span style="margin-right:6px;">&#128221;</span> Observa\u00e7\u00f5es
      </h3>
      <p style="font-size:13px;color:#4a5568;font-family:'Segoe UI',sans-serif;line-height:1.6;margin:0;padding:10px;background:#f7fafc;border-radius:6px;border-left:3px solid #4f46e5;">${observacoes.replace(/\n/g, '<br>')}</p>
    </div>` : ''}
  </div>
  <div style="background:#f7fafc;padding:12px 24px;border-top:1px solid #e2e8f0;text-align:center;">
    <p style="margin:0;font-size:11px;color:#a0aec0;font-family:'Segoe UI',sans-serif;">Gerado por Btin - Central de Atendimento | ${dataAtual}</p>
  </div>
</div>`;

    document.getElementById('crm-html-output').value = htmlCode;
    document.getElementById('crm-code-area').classList.remove('hidden');

    // Also show preview
    document.getElementById('crm-preview-content').innerHTML = htmlCode;
    document.getElementById('crm-preview-area').classList.remove('hidden');

    // Save to history
    const chamados = JSON.parse(localStorage.getItem('btin_chamados') || '[]');
    chamados.unshift({
        id: Date.now(),
        empresa,
        tema,
        data: dataAtual,
        html: htmlCode
    });
    localStorage.setItem('btin_chamados', JSON.stringify(chamados));

    incrementStat('chamados');
    incrementStat('salvos');
    loadHistory();
    showToast('C\u00f3digo HTML do chamado gerado com sucesso!', 'success');
}

function previewChamado() {
    gerarChamadoCRM();
}

function copiarCodigoCRM() {
    const output = document.getElementById('crm-html-output');
    output.select();
    navigator.clipboard.writeText(output.value).then(() => {
        showToast('C\u00f3digo HTML copiado para a \u00e1rea de transfer\u00eancia!', 'success');
    });
}

function limparChamado() {
    document.getElementById('crm-empresa').value = '';
    document.getElementById('crm-cnpj-empresa').value = '';
    document.getElementById('crm-tema').value = '';
    document.getElementById('crm-procedimentos').value = '';
    document.getElementById('crm-atualizado').checked = false;
    document.getElementById('crm-nuvem').checked = false;
    document.getElementById('crm-local').checked = false;
    document.getElementById('crm-versao').value = '';
    document.getElementById('crm-modulo').value = '';
    document.getElementById('crm-observacoes').value = '';
    document.getElementById('crm-code-area').classList.add('hidden');
    document.getElementById('crm-preview-area').classList.add('hidden');
    showToast('Campos do chamado limpos.', 'info');
}

// ==================== GERENCIADOR DE IMAGENS ====================

let pastedImages = [];
let currentZoomLevel = 100;

function initImagePaste() {
    const pasteZone = document.getElementById('paste-zone');
    if (!pasteZone) return;

    // Paste event
    pasteZone.addEventListener('paste', handleImagePaste);
    document.addEventListener('paste', (e) => {
        const activeSection = document.querySelector('#gerenciar-imagens.active');
        if (activeSection) handleImagePaste(e);
    });

    // Drag & Drop
    pasteZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        pasteZone.style.borderColor = 'var(--primary)';
        pasteZone.style.background = 'rgba(99, 102, 241, 0.08)';
    });

    pasteZone.addEventListener('dragleave', () => {
        pasteZone.style.borderColor = '';
        pasteZone.style.background = '';
    });

    pasteZone.addEventListener('drop', (e) => {
        e.preventDefault();
        pasteZone.style.borderColor = '';
        pasteZone.style.background = '';

        const files = e.dataTransfer.files;
        for (let i = 0; i < files.length; i++) {
            if (files[i].type.startsWith('image/')) {
                const reader = new FileReader();
                reader.onload = (ev) => {
                    addImage(ev.target.result);
                };
                reader.readAsDataURL(files[i]);
            }
        }
    });
}

function handleImagePaste(e) {
    const items = e.clipboardData?.items;
    if (!items) return;

    for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith('image/')) {
            e.preventDefault();
            const blob = items[i].getAsFile();
            const reader = new FileReader();
            reader.onload = (ev) => {
                addImage(ev.target.result);
            };
            reader.readAsDataURL(blob);
        }
    }
}

function addImage(dataUrl) {
    const id = Date.now() + Math.random().toString(36).substr(2, 5);
    pastedImages.push({ id, src: dataUrl });
    renderImages();
    showToast('Imagem adicionada com sucesso!', 'success');
}

function renderImages() {
    const container = document.getElementById('images-container');
    if (pastedImages.length === 0) {
        container.innerHTML = '';
        return;
    }

    container.innerHTML = pastedImages.map((img, index) => `
        <div class="image-card" data-id="${img.id}">
            <img src="${img.src}" alt="Print ${index + 1}" onclick="abrirZoom('${img.id}')">
            <div class="image-card-actions">
                <span class="image-num">Print #${index + 1}</span>
                <div class="image-btns">
                    <button class="image-btn image-btn-zoom" onclick="abrirZoom('${img.id}')" title="Zoom">
                        <i class="fas fa-search-plus"></i>
                    </button>
                    <button class="image-btn image-btn-delete" onclick="removerImagem('${img.id}')" title="Excluir">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

function removerImagem(id) {
    pastedImages = pastedImages.filter(img => img.id !== id);
    renderImages();
    showToast('Imagem removida.', 'info');
}

function abrirZoom(id) {
    const img = pastedImages.find(i => i.id === id);
    if (!img) return;

    const modal = document.getElementById('image-zoom-modal');
    const zoomImg = document.getElementById('zoom-image');
    zoomImg.src = img.src;
    currentZoomLevel = 100;
    zoomImg.style.transform = `scale(1)`;
    document.getElementById('zoom-level').textContent = '100%';
    modal.classList.remove('hidden');
}

function fecharZoom() {
    document.getElementById('image-zoom-modal').classList.add('hidden');
}

function zoomIn() {
    currentZoomLevel = Math.min(currentZoomLevel + 25, 400);
    applyZoom();
}

function zoomOut() {
    currentZoomLevel = Math.max(currentZoomLevel - 25, 25);
    applyZoom();
}

function zoomReset() {
    currentZoomLevel = 100;
    applyZoom();
}

function applyZoom() {
    document.getElementById('zoom-image').style.transform = `scale(${currentZoomLevel / 100})`;
    document.getElementById('zoom-level').textContent = `${currentZoomLevel}%`;
}

function exportarImagensHTML() {
    if (pastedImages.length === 0) {
        showToast('Nenhuma imagem para exportar.', 'warning');
        return;
    }

    let htmlContent = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<title>Imagens - Chamado</title>
<style>
  body { font-family: 'Segoe UI', sans-serif; background: #f8fafc; padding: 20px; }
  .container { max-width: 900px; margin: 0 auto; }
  h1 { color: #4f46e5; text-align: center; margin-bottom: 20px; }
  .img-wrapper { margin-bottom: 20px; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; background: white; box-shadow: 0 2px 8px rgba(0,0,0,0.06); }
  .img-wrapper img { width: 100%; display: block; }
  .img-label { padding: 8px 12px; background: #f7fafc; border-top: 1px solid #e2e8f0; font-size: 12px; color: #718096; }
</style>
</head>
<body>
<div class="container">
  <h1>Anexo de Imagens</h1>
  ${pastedImages.map((img, i) => `
  <div class="img-wrapper">
    <img src="${img.src}" alt="Print ${i + 1}">
    <div class="img-label">Print #${i + 1}</div>
  </div>`).join('\n')}
</div>
</body>
</html>`;

    const blob = new Blob([htmlContent], { type: 'text/html' });
    downloadBlob(blob, `imagens_chamado_${Date.now()}.html`);
    showToast('Arquivo HTML com imagens exportado!', 'success');
}

function exportarImagensPDF() {
    if (pastedImages.length === 0) {
        showToast('Nenhuma imagem para exportar.', 'warning');
        return;
    }

    // Create a printable HTML page and use print dialog for PDF
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<title>Imagens - Chamado</title>
<style>
  body { font-family: 'Segoe UI', sans-serif; padding: 20px; }
  .container { max-width: 100%; }
  h1 { color: #4f46e5; text-align: center; margin-bottom: 20px; font-size: 18px; }
  .img-wrapper { margin-bottom: 15px; page-break-inside: avoid; border: 1px solid #ddd; border-radius: 6px; overflow: hidden; }
  .img-wrapper img { width: 100%; display: block; }
  .img-label { padding: 6px 10px; background: #f0f0f0; font-size: 11px; color: #666; }
  @media print {
    body { padding: 0; margin: 0; }
    .img-wrapper { break-inside: avoid; }
  }
</style>
</head>
<body>
<div class="container">
  <h1>Anexo de Imagens</h1>
  ${pastedImages.map((img, i) => `
  <div class="img-wrapper">
    <img src="${img.src}" alt="Print ${i + 1}">
    <div class="img-label">Print #${i + 1}</div>
  </div>`).join('\n')}
</div>
<script>
  window.onload = function() { window.print(); };
<\/script>
</body>
</html>`);
    printWindow.document.close();
    showToast('Janela de impress\u00e3o aberta. Selecione "Salvar como PDF".', 'info');
}

function limparTodasImagens() {
    if (pastedImages.length === 0) {
        showToast('N\u00e3o h\u00e1 imagens para limpar.', 'info');
        return;
    }
    if (confirm('Tem certeza que deseja remover todas as imagens?')) {
        pastedImages = [];
        renderImages();
        showToast('Todas as imagens foram removidas.', 'info');
    }
}

function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
}

// ==================== CRIAR LINKS ====================

function setLinkColor(color) {
    document.getElementById('link-cor').value = color;
}

function gerarLink() {
    const texto = document.getElementById('link-texto').value.trim();
    const url = document.getElementById('link-url').value.trim();
    const cor = document.getElementById('link-cor').value;
    const tamanho = document.getElementById('link-tamanho').value;
    const negrito = document.getElementById('link-negrito').checked;
    const novaAba = document.getElementById('link-nova-aba').checked;

    if (!texto || !url) {
        showToast('Preencha o texto e a URL do link.', 'warning');
        return;
    }

    const style = `color:${cor};font-size:${tamanho};${negrito ? 'font-weight:bold;' : ''}text-decoration:underline;font-family:'Segoe UI',Tahoma,sans-serif;`;
    const target = novaAba ? ' target="_blank" rel="noopener noreferrer"' : '';
    const htmlCode = `<a href="${url}" style="${style}"${target}>${texto}</a>`;

    // Preview
    document.getElementById('link-preview-content').innerHTML = htmlCode;
    document.getElementById('link-preview').classList.remove('hidden');

    // Code
    document.getElementById('link-html-output').value = htmlCode;
    document.getElementById('link-code-area').classList.remove('hidden');

    // Save link
    const links = JSON.parse(localStorage.getItem('btin_links') || '[]');
    links.unshift({
        id: Date.now(),
        texto,
        url,
        html: htmlCode,
        data: new Date().toLocaleString('pt-BR')
    });
    localStorage.setItem('btin_links', JSON.stringify(links));

    incrementStat('salvos');
    loadHistory();
    loadSavedLinks();
    showToast('Link HTML gerado com sucesso!', 'success');
}

function copiarCodigoLink() {
    const output = document.getElementById('link-html-output');
    output.select();
    navigator.clipboard.writeText(output.value).then(() => {
        showToast('C\u00f3digo do link copiado!', 'success');
    });
}

function loadSavedLinks() {
    const links = JSON.parse(localStorage.getItem('btin_links') || '[]');
    const container = document.getElementById('links-list');
    const wrapper = document.getElementById('links-salvos');

    if (links.length === 0) {
        wrapper.classList.add('hidden');
        return;
    }

    wrapper.classList.remove('hidden');
    container.innerHTML = links.map(link => `
        <div class="history-item" style="margin-bottom: 0.75rem;">
            <div class="history-item-header">
                <span class="history-item-title">${link.texto}</span>
                <span class="history-item-date">${link.data}</span>
            </div>
            <div style="margin: 0.5rem 0;">${link.html}</div>
            <div class="history-item-actions">
                <button class="btn btn-sm btn-accent" onclick="copiarTexto(\`${link.html.replace(/`/g, '\\`')}\`)">
                    <i class="fas fa-copy"></i> Copiar HTML
                </button>
                <button class="btn btn-sm btn-danger" onclick="excluirLink(${link.id})">
                    <i class="fas fa-trash"></i> Excluir
                </button>
            </div>
        </div>
    `).join('');
}

function excluirLink(id) {
    let links = JSON.parse(localStorage.getItem('btin_links') || '[]');
    links = links.filter(l => l.id !== id);
    localStorage.setItem('btin_links', JSON.stringify(links));
    loadSavedLinks();
    loadHistory();
    showToast('Link exclu\u00eddo.', 'info');
}

// ==================== HISTORY ====================

function switchHistoryTab(tabId) {
    document.querySelectorAll('.history-tab').forEach(tab => {
        tab.classList.toggle('active', tab.dataset.tab === tabId);
    });
    document.querySelectorAll('.history-content').forEach(content => {
        content.classList.toggle('active', content.id === tabId);
    });
}

function loadHistory() {
    loadHistoryConsultas();
    loadHistoryChamados();
    loadHistoryLinks();
    loadSavedLinks();
}

function loadHistoryConsultas() {
    const consultas = JSON.parse(localStorage.getItem('btin_consultas') || '[]');
    const container = document.getElementById('hist-consultas-list');

    if (consultas.length === 0) {
        container.innerHTML = '<div class="history-empty"><i class="fas fa-search"></i>Nenhuma consulta salva</div>';
        return;
    }

    container.innerHTML = consultas.map(c => `
        <div class="history-item">
            <div class="history-item-header">
                <span class="history-item-title">NF ${c.numero} - ${c.uf}</span>
                <span class="history-item-date">${c.data}</span>
            </div>
            <div class="history-item-body">
                <strong>CNPJ:</strong> ${c.cnpj} | <strong>Modelo:</strong> ${c.modelo}<br>
                <strong>Chave:</strong> <span style="font-size: 0.8rem; word-break: break-all;">${c.chave}</span>
            </div>
            <div class="history-item-actions">
                <button class="btn btn-sm btn-primary" onclick="document.getElementById('chave-acesso').value='${c.chave}'; navigateTo('consulta-nfe'); consultarNFe();">
                    <i class="fas fa-redo"></i> Reconsultar
                </button>
                <button class="btn btn-sm btn-accent" onclick="copiarTexto('${c.chave}')">
                    <i class="fas fa-copy"></i> Copiar Chave
                </button>
                <button class="btn btn-sm btn-danger" onclick="excluirConsulta(${c.id})">
                    <i class="fas fa-trash"></i> Excluir
                </button>
            </div>
        </div>
    `).join('');
}

function loadHistoryChamados() {
    const chamados = JSON.parse(localStorage.getItem('btin_chamados') || '[]');
    const container = document.getElementById('hist-chamados-list');

    if (chamados.length === 0) {
        container.innerHTML = '<div class="history-empty"><i class="fas fa-headset"></i>Nenhum chamado salvo</div>';
        return;
    }

    container.innerHTML = chamados.map(c => `
        <div class="history-item">
            <div class="history-item-header">
                <span class="history-item-title">${c.empresa} - ${c.tema}</span>
                <span class="history-item-date">${c.data}</span>
            </div>
            <div class="history-item-actions">
                <button class="btn btn-sm btn-accent" onclick="copiarTexto(atob('${btoa(c.html)}'))">
                    <i class="fas fa-copy"></i> Copiar HTML
                </button>
                <button class="btn btn-sm btn-danger" onclick="excluirChamado(${c.id})">
                    <i class="fas fa-trash"></i> Excluir
                </button>
            </div>
        </div>
    `).join('');
}

function loadHistoryLinks() {
    const links = JSON.parse(localStorage.getItem('btin_links') || '[]');
    const container = document.getElementById('hist-links-list');

    if (links.length === 0) {
        container.innerHTML = '<div class="history-empty"><i class="fas fa-link"></i>Nenhum link salvo</div>';
        return;
    }

    container.innerHTML = links.map(l => `
        <div class="history-item">
            <div class="history-item-header">
                <span class="history-item-title">${l.texto}</span>
                <span class="history-item-date">${l.data}</span>
            </div>
            <div class="history-item-body">
                <strong>URL:</strong> <a href="${l.url}" target="_blank" style="color: var(--primary-light);">${l.url}</a>
            </div>
            <div class="history-item-actions">
                <button class="btn btn-sm btn-accent" onclick="copiarTexto(atob('${btoa(l.html)}'))">
                    <i class="fas fa-copy"></i> Copiar HTML
                </button>
                <button class="btn btn-sm btn-danger" onclick="excluirLink(${l.id})">
                    <i class="fas fa-trash"></i> Excluir
                </button>
            </div>
        </div>
    `).join('');
}

function excluirConsulta(id) {
    let consultas = JSON.parse(localStorage.getItem('btin_consultas') || '[]');
    consultas = consultas.filter(c => c.id !== id);
    localStorage.setItem('btin_consultas', JSON.stringify(consultas));
    loadHistory();
    showToast('Consulta exclu\u00edda.', 'info');
}

function excluirChamado(id) {
    let chamados = JSON.parse(localStorage.getItem('btin_chamados') || '[]');
    chamados = chamados.filter(c => c.id !== id);
    localStorage.setItem('btin_chamados', JSON.stringify(chamados));
    loadHistory();
    showToast('Chamado exclu\u00eddo.', 'info');
}

// ==================== STATS ====================

function loadStats() {
    const stats = JSON.parse(localStorage.getItem('btin_stats') || '{"consultas":0,"xmls":0,"chamados":0,"salvos":0}');
    document.getElementById('stat-consultas').textContent = stats.consultas;
    document.getElementById('stat-xmls').textContent = stats.xmls;
    document.getElementById('stat-chamados').textContent = stats.chamados;
    document.getElementById('stat-salvos').textContent = stats.salvos;
}

function incrementStat(key) {
    const stats = JSON.parse(localStorage.getItem('btin_stats') || '{"consultas":0,"xmls":0,"chamados":0,"salvos":0}');
    stats[key] = (stats[key] || 0) + 1;
    localStorage.setItem('btin_stats', JSON.stringify(stats));

    const el = document.getElementById(`stat-${key}`);
    if (el) {
        el.textContent = stats[key];
        el.style.transform = 'scale(1.3)';
        setTimeout(() => el.style.transform = 'scale(1)', 300);
    }
}

// ==================== UTILITIES ====================

function copiarTexto(text) {
    navigator.clipboard.writeText(text).then(() => {
        showToast('Copiado para a \u00e1rea de transfer\u00eancia!', 'success');
    });
}

// Keyboard shortcut: Escape to close modal
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        fecharZoom();
    }
});
