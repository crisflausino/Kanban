package com.trabalho.kanban;

import org.springframework.data.jpa.repository.JpaRepository;

public interface TarefaRepository extends JpaRepository<Tarefa, String> {

	// O Spring monta a consulta pelo nome: "existe alguma tarefa com esse colunaId?"
	boolean existsByColunaId(String colunaId);

}
