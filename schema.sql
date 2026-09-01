-- =====================================================================
-- SCHEMA GERAL - RECUPERAÇÃO TRIMESTRAL
-- Bancos: eventhub_db (Aplicação 1 - MVC) e helpdesk_db (Aplicação 2 - REST)
-- Motor: MySQL 8.x (compatível com Aiven)
-- Execução: rode este script inteiro no MySQL Workbench conectado ao
-- servidor Aiven. Ele cria os dois bancos e todas as tabelas.
-- =====================================================================

-- =====================================================================
-- 1. BANCO DE DADOS: eventhub_db  (Aplicação 1 - MVC)
-- =====================================================================
CREATE DATABASE IF NOT EXISTS eventhub_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE eventhub_db;

-- ---------------------------------------------------------------------
-- Tabela: usuarios
-- Armazena tanto organizadores quanto participantes (campo "papel")
-- ---------------------------------------------------------------------
DROP TABLE IF EXISTS inscricoes;
DROP TABLE IF EXISTS eventos;
DROP TABLE IF EXISTS usuarios;

CREATE TABLE usuarios (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  nome          VARCHAR(120)      NOT NULL,
  email         VARCHAR(160)      NOT NULL UNIQUE,
  senha_hash    VARCHAR(255)      NOT NULL,
  papel         ENUM('organizador', 'participante') NOT NULL DEFAULT 'participante',
  criado_em     TIMESTAMP         NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em TIMESTAMP         NOT NULL DEFAULT CURRENT_TIMESTAMP
                                   ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Tabela: eventos
-- Criado e gerido por usuários com papel = organizador
-- ---------------------------------------------------------------------
CREATE TABLE eventos (
  id                 INT AUTO_INCREMENT PRIMARY KEY,
  titulo             VARCHAR(160)   NOT NULL,
  descricao          TEXT           NULL,
  local_evento       VARCHAR(200)   NULL,
  data_inicio        DATETIME       NOT NULL,
  data_fim           DATETIME       NULL,
  capacidade_maxima  INT            NOT NULL DEFAULT 0, -- 0 = ilimitado
  categoria          VARCHAR(80)    NULL,
  imagem_url         VARCHAR(255)   NULL,
  status             ENUM('rascunho','publicado','cancelado','encerrado')
                                    NOT NULL DEFAULT 'publicado',
  organizador_id     INT            NOT NULL,
  criado_em          TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em      TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP
                                     ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_eventos_organizador
    FOREIGN KEY (organizador_id) REFERENCES usuarios(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  INDEX idx_eventos_data_inicio (data_inicio),
  INDEX idx_eventos_status (status)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Tabela: inscricoes
-- Um participante só pode se inscrever uma vez no mesmo evento
-- ---------------------------------------------------------------------
CREATE TABLE inscricoes (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  evento_id       INT       NOT NULL,
  participante_id INT       NOT NULL,
  status          ENUM('confirmada','cancelada','presenca_confirmada')
                            NOT NULL DEFAULT 'confirmada',
  inscrito_em     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_inscricoes_evento
    FOREIGN KEY (evento_id) REFERENCES eventos(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT fk_inscricoes_participante
    FOREIGN KEY (participante_id) REFERENCES usuarios(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT uq_inscricao_unica UNIQUE (evento_id, participante_id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Dados de exemplo (opcional - útil para testar o deploy rapidamente)
-- Senha de exemplo para todos: "Senha123!" (troque o hash pelo gerado
-- pela sua aplicação com bcrypt; este é apenas ilustrativo)
-- ---------------------------------------------------------------------
INSERT INTO usuarios (nome, email, senha_hash, papel) VALUES
('Ana Organizadora', 'ana.organizadora@eventhub.com', '$2b$10$exemploHashSubstituirNaAplicacao1234567890abcdefghij', 'organizador'),
('Bruno Participante', 'bruno.participante@eventhub.com', '$2b$10$exemploHashSubstituirNaAplicacao1234567890abcdefghij', 'participante');

INSERT INTO eventos (titulo, descricao, local_evento, data_inicio, data_fim, capacidade_maxima, categoria, status, organizador_id) VALUES
('Semana de Tecnologia 2026', 'Palestras e workshops sobre desenvolvimento web e IA.', 'Auditório Central', '2026-10-12 09:00:00', '2026-10-14 18:00:00', 150, 'Tecnologia', 'publicado', 1);


-- =====================================================================
-- 2. BANCO DE DADOS: helpdesk_db  (Aplicação 2 - API REST)
-- =====================================================================
CREATE DATABASE IF NOT EXISTS helpdesk_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE helpdesk_db;

DROP TABLE IF EXISTS comentarios_chamado;
DROP TABLE IF EXISTS chamados;
DROP TABLE IF EXISTS usuarios;

-- ---------------------------------------------------------------------
-- Tabela: usuarios
-- Papel: cliente (abre chamados) ou tecnico (atende chamados)
-- ---------------------------------------------------------------------
CREATE TABLE usuarios (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  nome          VARCHAR(120)  NOT NULL,
  email         VARCHAR(160)  NOT NULL UNIQUE,
  senha_hash    VARCHAR(255)  NOT NULL,
  papel         ENUM('cliente', 'tecnico') NOT NULL DEFAULT 'cliente',
  criado_em     TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP
                                ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Tabela: chamados
-- ---------------------------------------------------------------------
CREATE TABLE chamados (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  titulo          VARCHAR(160)  NOT NULL,
  descricao       TEXT          NOT NULL,
  categoria       VARCHAR(80)   NULL,
  prioridade      ENUM('baixa','media','alta','critica') NOT NULL DEFAULT 'media',
  status          ENUM('Aberto','Em Atendimento','Concluído') NOT NULL DEFAULT 'Aberto',
  cliente_id      INT           NOT NULL,
  tecnico_id      INT           NULL,
  criado_em       TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em   TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP
                                  ON UPDATE CURRENT_TIMESTAMP,
  encerrado_em    TIMESTAMP     NULL,
  CONSTRAINT fk_chamados_cliente
    FOREIGN KEY (cliente_id) REFERENCES usuarios(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT fk_chamados_tecnico
    FOREIGN KEY (tecnico_id) REFERENCES usuarios(id)
    ON DELETE SET NULL
    ON UPDATE CASCADE,
  INDEX idx_chamados_status (status),
  INDEX idx_chamados_prioridade (prioridade)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Tabela: comentarios_chamado
-- Histórico de interações/comentários dentro de um chamado
-- ---------------------------------------------------------------------
CREATE TABLE comentarios_chamado (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  chamado_id   INT       NOT NULL,
  autor_id     INT       NOT NULL,
  mensagem     TEXT      NOT NULL,
  criado_em    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_comentarios_chamado
    FOREIGN KEY (chamado_id) REFERENCES chamados(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT fk_comentarios_autor
    FOREIGN KEY (autor_id) REFERENCES usuarios(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Dados de exemplo (opcional)
-- ---------------------------------------------------------------------
INSERT INTO usuarios (nome, email, senha_hash, papel) VALUES
('Carla Cliente', 'carla.cliente@helpdesk.com', '$2b$10$exemploHashSubstituirNaAplicacao1234567890abcdefghij', 'cliente'),
('Diego Técnico', 'diego.tecnico@helpdesk.com', '$2b$10$exemploHashSubstituirNaAplicacao1234567890abcdefghij', 'tecnico');

INSERT INTO chamados (titulo, descricao, categoria, prioridade, status, cliente_id, tecnico_id) VALUES
('Impressora não conecta à rede', 'A impressora do setor financeiro não é reconhecida pela rede Wi-Fi desde ontem.', 'Infraestrutura', 'alta', 'Em Atendimento', 1, 2);

INSERT INTO comentarios_chamado (chamado_id, autor_id, mensagem) VALUES
(1, 2, 'Estou verificando as configurações de rede da impressora agora.');
