package com.trabalho.kanban;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

// Um bloco do quadro (Planejamento, A Fazer, ...). Tabela "colunas" no MySQL.
@Entity
@Table(name = "colunas")
public class Coluna {

	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	private String id;

	private String nome;

	private Integer ordem;

	public Coluna() {
	}

	public String getId() {
		return id;
	}

	public void setId(String id) {
		this.id = id;
	}

	public String getNome() {
		return nome;
	}

	public void setNome(String nome) {
		this.nome = nome;
	}

	public Integer getOrdem() {
		return ordem;
	}

	public void setOrdem(Integer ordem) {
		this.ordem = ordem;
	}

}
