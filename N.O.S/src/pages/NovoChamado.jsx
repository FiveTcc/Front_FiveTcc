import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import ocorrenciaService from "../services/ocorrenciaService";
import ambienteService from "../services/ambienteService";
import componenteService from "../services/componeteService";

export default function NovoChamado() {
  const navigate = useNavigate();

  // Dados da ocorrência
  const [micro, setMicro] = useState("");
  const [descricao, setDescricao] = useState("");
  const [categoria, setCategoria] = useState("Hardware");
  const [prioridade, setPrioridade] = useState("Selecione");

  // Relacionamentos com o banco
  const [componenteId, setComponenteId] = useState("");
  const [ambienteId, setAmbienteId] = useState("");
  const [ambienteBusca, setAmbienteBusca] = useState("");
  const [componenteBusca, setComponenteBusca] = useState("");
  const [filtroAmbiente, setFiltroAmbiente] = useState("");
  const [filtroComponente, setFiltroComponente] = useState("");

  // Controle da tela
  const [enviando, setEnviando] = useState(false);
  const [openSelect, setOpenSelect] = useState(null);
  const [mensagemModal, setMensagemModal] = useState(null);
  const [ambientes, setAmbientes] = useState([]);
  const [componentes, setComponentes] = useState([]);
  const categoriaRef = useRef(null);
  const prioridadeRef = useRef(null);
  const ambienteRef = useRef(null);
  const componenteRef = useRef(null);

  useEffect(() => {
    if (!openSelect) return;

    const refs = {
      categoria: categoriaRef,
      prioridade: prioridadeRef,
      ambiente: ambienteRef,
      componente: componenteRef,
    };
    const activeSelectRef = refs[openSelect];
    const closeOnOutsidePointerDown = (event) => {
      if (
        activeSelectRef.current &&
        !activeSelectRef.current.contains(event.target)
      ) {
        setOpenSelect(null);
      }
    };

    document.addEventListener("pointerdown", closeOnOutsidePointerDown);
    return () =>
      document.removeEventListener("pointerdown", closeOnOutsidePointerDown);
  }, [openSelect]);

  useEffect(() => {
    async function carregarAmbientes() {
      try {
        const resposta = await ambienteService.listarAmbientes();
        const lista = extrairLista(resposta, ["ambientes", "ambiente"])
          .map(normalizarAmbiente)
          .filter((item) => item.id && item.nome);
        setAmbientes(lista);
      } catch (error) {
        console.error("Erro ao carregar ambientes:", error);
      }
    }

    carregarAmbientes();
  }, []);

  useEffect(() => {
    async function carregarComponentes() {
      if (!ambienteId) {
        setComponentes([]);
        setComponenteId("");
        setComponenteBusca("");
        return;
      }

      const ambiente = ambientes.find((item) => String(item.id) === String(ambienteId));
      if (!ambiente?.nome) return;

      try {
        const resposta = await componenteService.buscarPorAmbiente(ambiente.nome);
        const lista = extrairLista(resposta, ["componentes", "componente"])
          .map(normalizarComponente)
          .filter((item) => item.id && item.nome);
        setComponentes(lista);
        setComponenteId("");
        setComponenteBusca("");
      } catch (error) {
        console.error("Erro ao carregar componentes:", error);
        setComponentes([]);
      }
    }

    carregarComponentes();
  }, [ambienteId, ambientes]);

  const categorias = [
    "Hardware",
    "Software",
    "Rede",
    "Acesso e Permissões",
    "Outros",
  ];

  const prioridades = [
    "Selecione",
    "Baixa",
    "Média",
    "Alta",
    "Crítica",
  ];

  // Converter valores para o padrão da API
  function normalizar(valor) {
    return valor
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/\s+/g, "_");
  }

  // Enviar formulário
  async function handleSubmit(e) {
    e.preventDefault();

    if (
      !micro.trim() ||
      !descricao.trim() ||
      !componenteId ||
      !ambienteId ||
      prioridade === "Selecione"
    ) {
      setMensagemModal({
        tipo: "erro",
        texto: "Preencha todos os campos obrigatórios.",
      });
      return;
    }

    try {
      setEnviando(true);

      const dados = {
        ocor_nome: micro.trim(),
        ocor_tipo: normalizar(categoria),
        ocor_prioridade: normalizar(prioridade),
        ocor_obs: descricao.trim(),
        componente_id: Number(componenteId),
        ambiente_id: Number(ambienteId),
      };

      console.log("Dados enviados:", dados);

      const response =
        await ocorrenciaService.abrirOcorrencia(dados);

      console.log("Ocorrência criada:", response);

      setMensagemModal({
        tipo: "sucesso",
        texto: "Chamado criado com sucesso!",
      });

    } catch (error) {
      console.error("Erro ao criar chamado:", error);

      setMensagemModal({
        tipo: "erro",
        texto:
          error.response?.data?.message ||
          "Não foi possível criar o chamado.",
      });

    } finally {
      setEnviando(false);
    }
  }

  function fecharMensagemModal() {
    const navegacaoAposFechar = mensagemModal?.tipo === "sucesso";
    setMensagemModal(null);
    if (navegacaoAposFechar) navigate("/ocorrencias");
  }

  return (
    <div className="pagina pagina--estreita">

      <header className="pagina__cabecalho">
        <div>
          <span className="rotulo-superior">Abertura</span>
          <h1>Nova ocorrência</h1>

          <p className="esmaecido">
            Descreva o problema com o máximo de detalhe
            possível para agilizar o atendimento.
          </p>
        </div>
      </header>

      <form
        className="card__novochamado formulario"
        onSubmit={handleSubmit}
      >

        {/* Nome da ocorrência */}
        <label>
          Título

          <input
            type="text"
            value={micro}
            onChange={(e) => setMicro(e.target.value)}
            placeholder="Ex.: PC-08 / Micro 12"
            required
          />
        </label>

        {/* Categoria e prioridade */}
        <div className="formulario__linha">

          <div className="personalizado-selecao" ref={categoriaRef}>
            <span className="personalizado-selecao__rotulo">
              Categoria
            </span>

            <button
              type="button"
              className={`personalizado-selecao__acionador ${
                openSelect === "categoria" ? "esta-aberto" : ""
              }`}
              onClick={() =>
                setOpenSelect((current) =>
                  current === "categoria" ? null : "categoria"
                )
              }
            >
              <span>{categoria}</span>
              <span className="personalizado-selecao__seta">▾</span>
            </button>

            {openSelect === "categoria" && (
              <div
                className="personalizado-selecao__menu"
                role="listbox"
                aria-label="Categoria"
              >
                {categorias.map((option) => (
                  <button
                    key={option}
                    type="button"
                    className={`personalizado-selecao__opcao ${
                      categoria === option ? "esta-selecionado" : ""
                    }`}
                    onClick={() => {
                      setCategoria(option);
                      setOpenSelect(null);
                    }}
                  >
                    {option}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="personalizado-selecao" ref={prioridadeRef}>
            <span className="personalizado-selecao__rotulo">
              Prioridade
            </span>

            <button
              type="button"
              className={`personalizado-selecao__acionador ${
                openSelect === "prioridade" ? "esta-aberto" : ""
              }`}
              onClick={() =>
                setOpenSelect((current) =>
                  current === "prioridade" ? null : "prioridade"
                )
              }
            >
              <span>{prioridade}</span>
              <span className="personalizado-selecao__seta">▾</span>
            </button>

            {openSelect === "prioridade" && (
              <div
                className="personalizado-selecao__menu"
                role="listbox"
                aria-label="Prioridade"
              >
                {prioridades.map((option) => (
                  <button
                    key={option}
                    type="button"
                    className={`personalizado-selecao__opcao ${
                      prioridade === option ? "esta-selecionado" : ""
                    }`}
                    onClick={() => {
                      setPrioridade(option);
                      setOpenSelect(null);
                    }}
                  >
                    {option}
                  </button>
                ))}
              </div>
            )}
          </div>

        </div>

        {/* Ambiente e componente */}
        <div className="formulario__linha">

          <div className="personalizado-selecao" ref={ambienteRef}>
            <span className="personalizado-selecao__rotulo">
              Ambiente
            </span>

            <div
              className={`personalizado-selecao__acionador personalizado-selecao__acionador--digitavel ${
                openSelect === "ambiente" ? "esta-aberto" : ""
              }`}
            >
              <input
                type="text"
                value={ambienteBusca}
                onFocus={() => setOpenSelect("ambiente")}
                onChange={(event) => {
                  const texto = event.target.value;
                  setAmbienteBusca(texto);
                  setFiltroAmbiente(texto);
                  setOpenSelect("ambiente");

                  const ambiente = ambientes.find(
                    (item) => item.nome.toLowerCase() === texto.toLowerCase()
                  );
                  setAmbienteId(ambiente ? String(ambiente.id) : "");

                  if (!ambiente) {
                    setComponenteId("");
                    setComponenteBusca("");
                  }
                }}
                placeholder="Digite o nome do ambiente"
                aria-label="Ambiente"
                required
              />
              <span className="personalizado-selecao__seta">▾</span>
            </div>

            {openSelect === "ambiente" && (
              <div
                className="personalizado-selecao__menu"
                role="listbox"
                aria-label="Ambiente"
              >
                {ambientes
                  .filter((item) =>
                    item.nome
                      .toLowerCase()
                      .includes(filtroAmbiente.toLowerCase())
                  )
                  .map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={`personalizado-selecao__opcao ${
                        ambienteId === String(item.id) ? "esta-selecionado" : ""
                      }`}
                      onClick={() => {
                        setAmbienteId(String(item.id));
                        setAmbienteBusca(item.nome);
                        setComponenteId("");
                        setComponenteBusca("");
                        setOpenSelect(null);
                      }}
                    >
                      {item.nome}
                    </button>
                  ))}
              </div>
            )}
          </div>

          <div className="personalizado-selecao" ref={componenteRef}>
            <span className="personalizado-selecao__rotulo">
              Componente
            </span>

            <div
              className={`personalizado-selecao__acionador personalizado-selecao__acionador--digitavel ${
                openSelect === "componente" ? "esta-aberto" : ""
              }`}
            >
              <input
                type="text"
                value={componenteBusca}
                onFocus={() => {
                  if (ambienteId) setOpenSelect("componente");
                }}
                onChange={(event) => {
                  if (!ambienteId) return;

                  const texto = event.target.value;
                  setComponenteBusca(texto);
                  setFiltroComponente(texto);
                  setOpenSelect("componente");

                  const componente = componentes.find(
                    (item) => item.nome.toLowerCase() === texto.toLowerCase()
                  );
                  setComponenteId(componente ? String(componente.id) : "");
                }}
                placeholder={
                  ambienteId
                    ? "Digite o nome do componente"
                    : "Selecione um ambiente primeiro"
                }
                aria-label="Componente"
                disabled={!ambienteId}
                required
              />
              <span className="personalizado-selecao__seta">▾</span>
            </div>

            {openSelect === "componente" && (
              <div
                className="personalizado-selecao__menu"
                role="listbox"
                aria-label="Componente"
              >
                {componentes
                  .filter((item) =>
                    item.nome
                      .toLowerCase()
                      .includes(filtroComponente.toLowerCase())
                  )
                  .map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={`personalizado-selecao__opcao ${
                        componenteId === String(item.id) ? "esta-selecionado" : ""
                      }`}
                      onClick={() => {
                        setComponenteId(String(item.id));
                        setComponenteBusca(item.nome);
                        setOpenSelect(null);
                      }}
                    >
                      {item.nome}
                    </button>
                  ))}
              </div>
            )}
          </div>

        </div>

        {/* Descrição */}
        <label className="formulario__descricao">
          Descrição

          <textarea
            rows={4}
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            placeholder="Detalhe o problema, mensagens de erro, quando começou..."
            required
          />
        </label>

        {/* Ações */}
        <div className="formulario__acoes">

          <button
            type="button"
            className="botao botao--cancelar"
            onClick={() => navigate(-1)}
            disabled={enviando}
          >
            Cancelar
          </button>

          <button
            type="submit"
            className="botao botao--principal"
            disabled={enviando}
          >
            {enviando ? "Enviando..." : "Enviar chamado"}
          </button>

        </div>

      </form>

      {mensagemModal && (
        <div
          className="novo-chamado-modal-fundo"
          onClick={fecharMensagemModal}
          role="presentation"
        >
          <div
            className={`novo-chamado-modal novo-chamado-modal--${mensagemModal.tipo}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="novo-chamado-modal-titulo"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="novo-chamado-modal__icone" aria-hidden="true">
              {mensagemModal.tipo === "sucesso" ? "✓" : "!"}
            </div>

            <h2 id="novo-chamado-modal-titulo">
              {mensagemModal.tipo === "sucesso"
                ? "Chamado criado"
                : "Não foi possível continuar"}
            </h2>

            <p>{mensagemModal.texto}</p>

            <button
              type="button"
              className="botao botao--principal"
              onClick={fecharMensagemModal}
              autoFocus
            >
              OK
            </button>
          </div>
        </div>
      )}

    </div>
  );
}

function extrairLista(resposta, chaves = []) {
  if (Array.isArray(resposta)) return resposta;
  if (!resposta || typeof resposta !== "object") return [];

  for (const chave of chaves) {
    if (Array.isArray(resposta[chave])) return resposta[chave];
  }

  if (Array.isArray(resposta.data)) return resposta.data;
  if (resposta.data && typeof resposta.data === "object") {
    for (const chave of chaves) {
      if (Array.isArray(resposta.data[chave])) return resposta.data[chave];
    }
  }

  return [];
}

function normalizarAmbiente(item) {
  const ambiente = item?.ambiente || item || {};
  return {
    id: ambiente.id_amb ?? ambiente.amb_id ?? ambiente.id,
    nome: ambiente.amb_nome ?? ambiente.nome ?? "",
  };
}

function normalizarComponente(item) {
  const componente = item?.componente || item || {};
  return {
    id: componente.id_compo ?? componente.compo_id ?? componente.id,
    nome: componente.compo_nome ?? componente.nome ?? "",
  };
}
