package com.trabalho.kanban;

import java.time.LocalDate;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

// Uma atividade (cartão) do quadro. Tabela "tarefas" no MySQL.
// O Spring liga dataEntrega -> data_entrega e colunaId -> coluna_id sozinho.
@Entity
@Table(name = "tarefas")
public class Tarefa {

	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	private String id;

	private String titulo;

	private String descricao;

	private LocalDate dataEntrega;

	private String prioridade;

	private String colunaId;

	public Tarefa() {
	}

	public String getId() {
		return id;
	}

	public void setId(String id) {
		this.id = id;
	}

	public String getTitulo() {
		return titulo;
	}

	public void setTitulo(String titulo) {
		this.titulo = titulo;
	}

	public String getDescricao() {
		return descricao;
	}

	public void setDescricao(String descricao) {
		this.descricao = descricao;
	}

	public LocalDate getDataEntrega() {
		return dataEntrega;
	}

	public void setDataEntrega(LocalDate dataEntrega) {
		this.dataEntrega = dataEntrega;
	}

	public String getPrioridade() {
		return prioridade;
	}

	public void setPrioridade(String prioridade) {
		this.prioridade = prioridade;
	}

	public String getColunaId() {
		return colunaId;
	}

	public void setColunaId(String colunaId) {
		this.colunaId = colunaId;
	}

}
