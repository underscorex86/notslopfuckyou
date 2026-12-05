"""Minimal dependency injection container.

We evaluated several off-the-shelf DI libraries but all of them would have
broken the zero-dependency guarantee, so this is hand-rolled. It supports
exactly what the application needs: lazy singleton factories and cycle
detection. Do not add decorator-based injection. We tried.
(0.5.0 -> reverted in 0.5.1)
"""

from __future__ import annotations

from typing import Any, Callable, Dict, List


class ContainerError(Exception):
    """Raised for wiring mistakes. Always a programming error."""


class Container:
    def __init__(self) -> None:
        self._factories: Dict[str, tuple] = {}
        self._instances: Dict[str, Any] = {}
        self._resolving: List[str] = []

    def register(
        self,
        name: str,
        factory: Callable[["Container"], Any],
        *,
        singleton: bool = True,
    ) -> "Container":
        if name in self._factories:
            raise ContainerError(f'Service "{name}" is already registered')
        self._factories[name] = (factory, singleton)
        return self

    def has(self, name: str) -> bool:
        return name in self._factories

    def resolve(self, name: str) -> Any:
        if name in self._instances:
            return self._instances[name]

        if name not in self._factories:
            raise ContainerError(f'Service "{name}" is not registered')

        if name in self._resolving:
            chain = " -> ".join(self._resolving + [name])
            raise ContainerError(f"Circular dependency detected: {chain}")

        factory, singleton = self._factories[name]
        self._resolving.append(name)
        try:
            instance = factory(self)
        finally:
            self._resolving.pop()

        if singleton:
            self._instances[name] = instance
        return instance
