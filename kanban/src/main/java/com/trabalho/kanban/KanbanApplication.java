package com.trabalho.kanban;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class KanbanApplication {

	public static void main(String[] args) {
		// Neste PC o Java não consegue abrir o servidor usando a pasta temporária do usuário
		// (erro "Unable to establish loopback connection"). Apontar para outra pasta resolve.
		if (System.getProperty("os.name").startsWith("Windows")
				&& System.getProperty("jdk.net.unixdomain.tmpdir") == null) {
			System.setProperty("jdk.net.unixdomain.tmpdir", "C:\\Users\\Public");
		}

		SpringApplication.run(KanbanApplication.class, args);
	}

}
