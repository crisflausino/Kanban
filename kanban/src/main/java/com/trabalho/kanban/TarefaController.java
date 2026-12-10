package com.trabalho.kanban;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

// Endpoints das atividades: /api/tarefas
@RestController
@RequestMapping("/api/tarefas")
@CrossOrigin
public class TarefaController {

	private final TarefaRepository tarefas;

	public TarefaController(TarefaRepository tarefas) {
		this.tarefas = tarefas;
	}

	// GET /api/tarefas -> todas as atividades
	@GetMapping
	public List<Tarefa> listar() {
		return tarefas.findAll();
	}

	// POST /api/tarefas -> cria uma atividade
	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	public Tarefa criar(@RequestBody Tarefa tarefa) {
		tarefa.setId(null); // o id é gerado automaticamente
		return tarefas.save(tarefa);
	}

	// PUT /api/tarefas/{id} -> edita ou move (troca o colunaId) uma atividade
	@PutMapping("/{id}")
	public Tarefa atualizar(@PathVariable String id, @RequestBody Tarefa dados) {
		Tarefa tarefa = tarefas.findById(id)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));

		tarefa.setTitulo(dados.getTitulo());
		tarefa.setDescricao(dados.getDescricao());
		tarefa.setDataEntrega(dados.getDataEntrega());
		tarefa.setPrioridade(dados.getPrioridade());
		tarefa.setColunaId(dados.getColunaId());

		return tarefas.save(tarefa);
	}

	// DELETE /api/tarefas/{id} -> exclui uma atividade
	@DeleteMapping("/{id}")
	public ResponseEntity<Void> excluir(@PathVariable String id) {
		if (!tarefas.existsById(id)) {
			throw new ResponseStatusException(HttpStatus.NOT_FOUND);
		}
		tarefas.deleteById(id);
		return ResponseEntity.noContent().build();
	}

}
