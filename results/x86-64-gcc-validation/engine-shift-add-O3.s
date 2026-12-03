	.file	"engine.c"
	.text
	.p2align 4
	.globl	sm
	.type	sm, @function
sm:
.LFB3:
	.cfi_startproc
	movl	%edi, %edx
	movl	%esi, %r9d
	movl	$31, %r8d
	movq	%rdx, %rax
	leaq	(%rdx,%rdx,2), %rdx
	shrq	$32, %rdx
	movl	%eax, %r10d
	subl	%edx, %r10d
	shrl	%r10d
	addl	%edx, %r10d
	shrl	$30, %r10d
	movl	%r10d, %edx
	sall	$31, %edx
	subl	%r10d, %edx
	subl	%edx, %eax
	movl	%eax, %r10d
	movl	$1, %eax
	.p2align 4
	.p2align 3
.L2:
	movl	%eax, %edx
	movl	%eax, %edi
	movl	$31, %esi
	xorl	%eax, %eax
	.p2align 6
	.p2align 4
	.p2align 3
.L3:
	movl	%edi, %ecx
	shrl	%edi
	andl	$1, %ecx
	negl	%ecx
	andl	%edx, %ecx
	leal	-2147483647(%rax,%rcx), %ecx
	movl	%ecx, %eax
	sarl	$31, %eax
	andl	$2147483647, %eax
	addl	%ecx, %eax
	leal	-2147483647(%rdx,%rdx), %ecx
	movl	%ecx, %edx
	sarl	$31, %edx
	andl	$2147483647, %edx
	addl	%ecx, %edx
	subl	$1, %esi
	jne	.L3
	btl	%r8d, %r9d
	jc	.L13
.L4:
	subl	$1, %r8d
	jnb	.L2
	ret
.L13:
	movl	%eax, %edx
	movl	%r10d, %edi
	xorl	%eax, %eax
	movl	$31, %esi
	.p2align 6
	.p2align 4
	.p2align 3
.L5:
	movl	%edi, %ecx
	shrl	%edi
	andl	$1, %ecx
	negl	%ecx
	andl	%edx, %ecx
	leal	-2147483647(%rax,%rcx), %ecx
	movl	%ecx, %eax
	sarl	$31, %eax
	andl	$2147483647, %eax
	addl	%ecx, %eax
	leal	-2147483647(%rdx,%rdx), %ecx
	movl	%ecx, %edx
	sarl	$31, %edx
	andl	$2147483647, %edx
	addl	%ecx, %edx
	subl	$1, %esi
	jne	.L5
	jmp	.L4
	.cfi_endproc
.LFE3:
	.size	sm, .-sm
	.p2align 4
	.globl	sma
	.type	sma, @function
sma:
.LFB4:
	.cfi_startproc
	movl	%edi, %edx
	movl	%esi, %r9d
	movl	$31, %ecx
	movq	%rdx, %rax
	leaq	(%rdx,%rdx,2), %rdx
	shrq	$32, %rdx
	movl	%eax, %r8d
	subl	%edx, %r8d
	shrl	%r8d
	addl	%edx, %r8d
	shrl	$30, %r8d
	movl	%r8d, %edx
	sall	$31, %edx
	subl	%r8d, %edx
	subl	%edx, %eax
	movl	%eax, %r8d
	movl	$1, %eax
	.p2align 4
	.p2align 3
.L15:
	movl	%eax, %r10d
	movl	$31, %edx
	xorl	%esi, %esi
	.p2align 6
	.p2align 4
	.p2align 3
.L16:
	movl	%r10d, %edi
	shrl	%r10d
	andl	$1, %edi
	negl	%edi
	andl	%eax, %edi
	leal	-2147483647(%rsi,%rdi), %edi
	movl	%edi, %esi
	sarl	$31, %esi
	andl	$2147483647, %esi
	addl	%edi, %esi
	leal	-2147483647(%rax,%rax), %edi
	movl	%edi, %eax
	sarl	$31, %eax
	andl	$2147483647, %eax
	addl	%edi, %eax
	subl	$1, %edx
	jne	.L16
	movl	%esi, %eax
	movl	%r8d, %r11d
	movl	$31, %r10d
	.p2align 6
	.p2align 4
	.p2align 3
.L17:
	movl	%r11d, %edi
	shrl	%r11d
	andl	$1, %edi
	negl	%edi
	andl	%eax, %edi
	leal	-2147483647(%rdx,%rdi), %edi
	movl	%edi, %edx
	sarl	$31, %edx
	andl	$2147483647, %edx
	addl	%edi, %edx
	leal	-2147483647(%rax,%rax), %edi
	movl	%edi, %eax
	sarl	$31, %eax
	andl	$2147483647, %eax
	addl	%edi, %eax
	subl	$1, %r10d
	jne	.L17
	movl	%r9d, %edi
	shrl	%cl, %edi
	andl	$1, %edi
	leal	-1(%rdi), %eax
	negl	%edi
	andl	%esi, %eax
	andl	%edx, %edi
	orl	%edi, %eax
	subl	$1, %ecx
	jnb	.L15
	ret
	.cfi_endproc
.LFE4:
	.size	sma, .-sma
	.p2align 4
	.globl	ladder
	.type	ladder, @function
ladder:
.LFB5:
	.cfi_startproc
	movl	%edi, %eax
	movl	$1, %r11d
	movl	$31, %edi
	leaq	(%rax,%rax,2), %rcx
	movq	%rax, %rdx
	shrq	$32, %rcx
	subl	%ecx, %eax
	shrl	%eax
	addl	%ecx, %eax
	shrl	$30, %eax
	movl	%eax, %ecx
	sall	$31, %ecx
	subl	%eax, %ecx
	movl	%edx, %eax
	subl	%ecx, %eax
	.p2align 4
	.p2align 3
.L24:
	btl	%edi, %esi
	movl	%r11d, %r10d
	setc	%r8b
	testb	%r8b, %r8b
	cmovne	%eax, %r10d
	cmove	%eax, %r11d
	movl	$31, %eax
	xorl	%r9d, %r9d
	movl	%r10d, %edx
	.p2align 6
	.p2align 4
	.p2align 3
.L22:
	movl	%r11d, %ecx
	shrl	%r11d
	andl	$1, %ecx
	negl	%ecx
	andl	%edx, %ecx
	leal	-2147483647(%r9,%rcx), %ecx
	movl	%ecx, %r9d
	sarl	$31, %r9d
	andl	$2147483647, %r9d
	addl	%ecx, %r9d
	leal	-2147483647(%rdx,%rdx), %ecx
	movl	%ecx, %edx
	sarl	$31, %edx
	andl	$2147483647, %edx
	addl	%ecx, %edx
	subl	$1, %eax
	jne	.L22
	movl	%r10d, %r11d
	movl	$31, %ecx
	.p2align 6
	.p2align 4
	.p2align 3
.L23:
	movl	%r11d, %edx
	shrl	%r11d
	andl	$1, %edx
	negl	%edx
	andl	%r10d, %edx
	leal	-2147483647(%r10,%r10), %r10d
	leal	-2147483647(%rax,%rdx), %edx
	movl	%edx, %eax
	sarl	$31, %eax
	andl	$2147483647, %eax
	addl	%edx, %eax
	movl	%r10d, %edx
	sarl	$31, %edx
	andl	$2147483647, %edx
	addl	%edx, %r10d
	subl	$1, %ecx
	jne	.L23
	testb	%r8b, %r8b
	movl	%eax, %edx
	cmovne	%r9d, %edx
	cmove	%r9d, %eax
	movl	%edx, %r11d
	subl	$1, %edi
	jnb	.L24
	movl	%edx, %eax
	ret
	.cfi_endproc
.LFE5:
	.size	ladder, .-ladder
	.p2align 4
	.globl	measure
	.type	measure, @function
measure:
.LFB7:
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
	je	.L28
	leaq	48(%rsp), %rax
	movq	%rsi, %rbx
	movl	%r9d, %r12d
	movq	%rdx, %rbp
	movq	%rax, (%rsp)
	xorl	%r13d, %r13d
	.p2align 4
	.p2align 3
.L32:
	movq	(%rsp), %rsi
	movl	$1, %edi
	call	clock_gettime@PLT
	movq	56(%rsp), %r15
	imulq	$1000000000, 48(%rsp), %rax
	movq	%rax, 8(%rsp)
	testl	%r12d, %r12d
	je	.L30
	xorl	%r14d, %r14d
	.p2align 4
	.p2align 3
.L31:
	movq	40(%rsp), %rax
	movl	0(%rbp), %esi
	addl	$1, %r14d
	movl	(%rbx), %edi
	call	*%rax
	movl	%eax, sink(%rip)
	cmpl	%r14d, %r12d
	jne	.L31
.L30:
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
	jne	.L32
.L28:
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
.LFE7:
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
