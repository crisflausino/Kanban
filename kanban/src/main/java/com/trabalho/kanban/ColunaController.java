package com.trabalho.kanban;

import java.util.List;

import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

// Endpoints dos blocos: /api/colunas
@RestController
@RequestMapping("/api/colunas")
@CrossOrigin
public class ColunaController {

	private final ColunaRepository colunas;
	private final TarefaRepository tarefas;

	public ColunaController(ColunaRepository colunas, TarefaRepository tarefas) {
		this.colunas = colunas;
		this.tarefas = tarefas;
	}

	// GET /api/colunas -> todos os blocos, da esquerda para a direita
	@GetMapping
	public List<Coluna> listar() {
		return colunas.findAll(Sort.by("ordem"));
	}

	// POST /api/colunas -> cria um bloco
	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	public Coluna criar(@RequestBody Coluna coluna) {
		coluna.setId(null); // o id é gerado automaticamente
		return colunas.save(coluna);
	}

	// DELETE /api/colunas/{id} -> exclui um bloco vazio
	@DeleteMapping("/{id}")
	public ResponseEntity<Void> excluir(@PathVariable String id) {
		if (!colunas.existsById(id)) {
			throw new ResponseStatusException(HttpStatus.NOT_FOUND);
		}
		if (tarefas.existsByColunaId(id)) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, "O bloco ainda tem atividades");
		}
		colunas.deleteById(id);
		return ResponseEntity.noContent().build();
	}

}
