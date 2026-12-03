	.file	"engine.c"
	.text
	.p2align 4
	.globl	sm
	.type	sm, @function
sm:
.LFB2:
	.cfi_startproc
	movl	%edi, %eax
	movl	%esi, %r8d
	movl	$1, %ecx
	movl	$31, %esi
	leaq	(%rax,%rax,2), %rdx
	movq	%rax, %r9
	movabsq	$8589934597, %rdi
	shrq	$32, %rdx
	subl	%edx, %eax
	shrl	%eax
	addl	%edx, %eax
	shrl	$30, %eax
	movl	%eax, %edx
	sall	$31, %edx
	subl	%eax, %edx
	subl	%edx, %r9d
	.p2align 4
	.p2align 3
.L5:
	imulq	%rcx, %rcx
	movq	%rcx, %rax
	mulq	%rdi
	movq	%rcx, %rax
	subq	%rdx, %rax
	shrq	%rax
	addq	%rdx, %rax
	shrq	$30, %rax
	movq	%rax, %rdx
	salq	$31, %rdx
	subq	%rax, %rdx
	movq	%rcx, %rax
	subq	%rdx, %rax
	btl	%esi, %r8d
	jnc	.L2
	imulq	%r9, %rax
	movq	%rax, %rcx
	mulq	%rdi
	movq	%rcx, %rax
	subq	%rdx, %rax
	shrq	%rax
	addq	%rax, %rdx
	shrq	$30, %rdx
	movq	%rdx, %r10
	salq	$31, %r10
	subq	%rdx, %r10
	subl	%r10d, %ecx
	subl	$1, %esi
	jnb	.L5
	movl	%ecx, %eax
	ret
	.p2align 4,,10
	.p2align 3
.L2:
	movl	%eax, %ecx
	subl	$1, %esi
	jnb	.L5
	movl	%ecx, %eax
	ret
	.cfi_endproc
.LFE2:
	.size	sm, .-sm
	.p2align 4
	.globl	sma
	.type	sma, @function
sma:
.LFB3:
	.cfi_startproc
	movl	%edi, %eax
	pushq	%rbx
	.cfi_def_cfa_offset 16
	.cfi_offset 3, -16
	movl	%esi, %r10d
	movl	$31, %ecx
	leaq	(%rax,%rax,2), %rdx
	movq	%rax, %r9
	movl	$1, %esi
	movabsq	$8589934597, %r8
	shrq	$32, %rdx
	subl	%edx, %eax
	shrl	%eax
	addl	%edx, %eax
	shrl	$30, %eax
	movl	%eax, %edx
	sall	$31, %edx
	subl	%eax, %edx
	subl	%edx, %r9d
	.p2align 4
	.p2align 3
.L11:
	imulq	%rsi, %rsi
	movq	%rsi, %rax
	mulq	%r8
	movq	%rsi, %rax
	subq	%rdx, %rax
	shrq	%rax
	leaq	(%rdx,%rax), %rdi
	shrq	$30, %rdi
	movq	%rdi, %rax
	salq	$31, %rax
	subq	%rdi, %rax
	movq	%rsi, %rdi
	movl	%r10d, %esi
	subq	%rax, %rdi
	shrl	%cl, %esi
	movq	%rdi, %rbx
	movl	%esi, %r11d
	imulq	%r9, %rbx
	andl	$1, %r11d
	movl	%r11d, %esi
	subl	$1, %r11d
	negl	%esi
	andl	%edi, %r11d
	movq	%rbx, %rax
	mulq	%r8
	movq	%rbx, %rax
	subq	%rdx, %rax
	shrq	%rax
	addq	%rax, %rdx
	shrq	$30, %rdx
	movq	%rdx, %rax
	salq	$31, %rax
	subq	%rdx, %rax
	subq	%rax, %rbx
	andl	%ebx, %esi
	orl	%r11d, %esi
	subl	$1, %ecx
	jnb	.L11
	movl	%esi, %eax
	popq	%rbx
	.cfi_def_cfa_offset 8
	ret
	.cfi_endproc
.LFE3:
	.size	sma, .-sma
	.p2align 4
	.globl	ladder
	.type	ladder, @function
ladder:
.LFB4:
	.cfi_startproc
	movabsq	$8589934597, %r9
	movl	%edi, %eax
	movl	%edi, %ecx
	leaq	(%rax,%rax,2), %rax
	shrq	$32, %rax
	subl	%eax, %ecx
	shrl	%ecx
	addl	%eax, %ecx
	shrl	$30, %ecx
	movl	%ecx, %eax
	sall	$31, %eax
	subl	%ecx, %eax
	subl	%eax, %edi
	movl	$1, %eax
	movl	%edi, %ecx
	movl	$31, %edi
	.p2align 4
	.p2align 3
.L15:
	btl	%edi, %esi
	movl	%eax, %r11d
	setc	%r8b
	testb	%r8b, %r8b
	cmovne	%ecx, %r11d
	cmovne	%eax, %ecx
	imulq	%r11, %rcx
	movq	%rcx, %rax
	mulq	%r9
	movq	%rcx, %rax
	subq	%rdx, %rax
	shrq	%rax
	addq	%rax, %rdx
	shrq	$30, %rdx
	movq	%rdx, %rax
	salq	$31, %rax
	subq	%rdx, %rax
	subq	%rax, %rcx
	movq	%rcx, %r10
	movq	%r11, %rcx
	imulq	%r11, %rcx
	movq	%rcx, %rax
	mulq	%r9
	movq	%rcx, %rax
	subq	%rdx, %rax
	shrq	%rax
	addq	%rax, %rdx
	shrq	$30, %rdx
	movq	%rdx, %rax
	salq	$31, %rax
	subq	%rdx, %rax
	subq	%rax, %rcx
	testb	%r8b, %r8b
	movl	%ecx, %eax
	cmove	%r10d, %ecx
	cmovne	%r10d, %eax
	subl	$1, %edi
	jnb	.L15
	ret
	.cfi_endproc
.LFE4:
	.size	ladder, .-ladder
	.p2align 4
	.globl	measure
	.type	measure, @function
measure:
.LFB6:
	.cfi_startproc
	pushq	%r15
	.cfi_def_cfa_offset 16
	.cfi_offset 15, -16
	movl	%edi, %edi
	leaq	functions.0(%rip), %rax
	pushq	%r14
	.cfi_def_cfa_offset 24
	.cfi_offset 14, -24
	pushq	%r13
	.cfi_def_cfa_offset 32
	.cfi_offset 13, -32
	pushq	%r12
	.cfi_def_cfa_offset 40
	.cfi_offset 12, -40
	pushq	%rbp
	.cfi_def_cfa_offset 48
	.cfi_offset 6, -48
	pushq	%rbx
	.cfi_def_cfa_offset 56
	.cfi_offset 3, -56
	subq	$72, %rsp
	.cfi_def_cfa_offset 128
	movq	(%rax,%rdi,8), %rax
	movq	%rcx, 16(%rsp)
	movq	%r8, 24(%rsp)
	movq	%rax, 40(%rsp)
	testq	%r8, %r8
	je	.L17
	leaq	48(%rsp), %rax
	movq	%rsi, %rbx
	movl	%r9d, %r12d
	movq	%rdx, %rbp
	movq	%rax, (%rsp)
	xorl	%r13d, %r13d
	.p2align 4
	.p2align 3
.L21:
	movq	(%rsp), %rsi
	movl	$1, %edi
	call	clock_gettime@PLT
	movq	56(%rsp), %r15
	imulq	$1000000000, 48(%rsp), %rax
	movq	%rax, 8(%rsp)
	testl	%r12d, %r12d
	je	.L19
	xorl	%r14d, %r14d
	.p2align 4
	.p2align 3
.L20:
	movq	40(%rsp), %rax
	movl	0(%rbp), %esi
	addl	$1, %r14d
	movl	(%rbx), %edi
	call	*%rax
	movl	%eax, sink(%rip)
	cmpl	%r14d, %r12d
	jne	.L20
.L19:
	movq	(%rsp), %rsi
	movl	$1, %edi
	addq	$4, %rbp
	addq	$4, %rbx
	call	clock_gettime@PLT
	movq	8(%rsp), %rcx
	movq	16(%rsp), %rdx
	imulq	$1000000000, 48(%rsp), %rax
	subq	%r15, %rax
	addq	56(%rsp), %rax
	subq	%rcx, %rax
	movq	%rax, (%rdx,%r13,8)
	addq	$1, %r13
	cmpq	%r13, 24(%rsp)
	jne	.L21
.L17:
	addq	$72, %rsp
	.cfi_def_cfa_offset 56
	popq	%rbx
	.cfi_def_cfa_offset 48
	popq	%rbp
	.cfi_def_cfa_offset 40
	popq	%r12
	.cfi_def_cfa_offset 32
	popq	%r13
	.cfi_def_cfa_offset 24
	popq	%r14
	.cfi_def_cfa_offset 16
	popq	%r15
	.cfi_def_cfa_offset 8
	ret
	.cfi_endproc
.LFE6:
	.size	measure, .-measure
	.section	.data.rel.ro.local,"aw"
	.align 16
	.type	functions.0, @object
	.size	functions.0, 24
functions.0:
	.quad	sm
	.quad	sma
	.quad	ladder
	.local	sink
	.comm	sink,4,4
	.ident	"GCC: (Debian 14.2.0-19) 14.2.0"
	.section	.note.GNU-stack,"",@progbits
